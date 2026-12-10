import { api, ApiError } from "./api";
import { getSession, setSession } from "./auth";
import { getJSON, setJSON, safeRemove } from "./storage";
import { getProgress, resetProgress } from "./progress";
import { LANG_IDS, isLangId, type LangId } from "../languages";
import {
  PROJECT_DELETED,
  listProjects,
  projectKey,
  putLocalProject,
  removeLocalProject,
} from "./projects";

/**
 * Keeps "My programs" in the user's account, so they follow a logged-in student or personal
 * account to any computer. The unnamed program stays in this browser only.
 *
 *   kalam:synced          -> { [programId]: { at, remote, name } } what was last sent/received
 *   kalam:sync-deletes    -> program ids deleted here, still to delete on the server
 *
 * A full sync (on login and when the app opens) takes the server's copy of every program that
 * wasn't changed here since the last sync; then everything changed here is sent. While the app
 * is open, changes are sent every few seconds.
 */
interface Synced {
  /** savedAt of the local copy when it was last in step with the server. */
  at: number;
  /** Server's updated_at at that time. */
  remote: string;
  name: string;
}
interface RemoteProgram {
  id: string;
  language: string;
  name: string;
  code: string;
  updated_at: string;
}

const SYNCED = "kalam:synced";
const DELETES = "kalam:sync-deletes";
/** Fired with the ids of programs whose code came from the server (the editor reloads them). */
export const PROGRAMS_PULLED = "kalam:programs-pulled";

const syncs = () => {
  const s = getSession();
  return s?.role === "learner" || s?.role === "student";
};
const getSynced = () => getJSON<Record<string, Synced>>(SYNCED, {});
const savedAt = (id: string) =>
  getJSON<{ savedAt?: number } | null>(projectKey(id), null)?.savedAt ?? 0;
const codeOf = (id: string) =>
  getJSON<{ code?: string } | null>(projectKey(id), null)?.code ?? "";

let running: Promise<void> | null = null;

/** Sends what changed here. With `full`, first takes the newer programs from the server. */
export function syncPrograms(full = false): Promise<void> {
  if (!syncs()) return Promise.resolve();
  // One at a time; a full sync asked during a quick one runs after it.
  const next = (running ?? Promise.resolve())
    .then(() => doSync(full))
    .catch(() => {});
  running = next.finally(() => {
    if (running === next) running = null;
  });
  return next;
}

async function doSync(full: boolean): Promise<void> {
  if (!syncs()) return;
  const synced = getSynced();

  for (const id of getJSON<string[]>(DELETES, [])) {
    await api(`/api/programs/${encodeURIComponent(id)}`, { method: "DELETE" });
    delete synced[id];
    setJSON(
      DELETES,
      getJSON<string[]>(DELETES, []).filter((x) => x !== id),
    );
  }

  if (full) {
    const remote = await api<RemoteProgram[]>("/api/programs");
    const pulled: string[] = [];
    const seen = new Set<string>();
    for (const r of remote) {
      if (!isLangId(r.language)) continue;
      seen.add(r.id);
      const s = synced[r.id];
      const local = listProjects(r.language).find((p) => p.id === r.id);
      const changedHere =
        !!local && (!s || savedAt(r.id) > s.at || local.name !== s.name);
      if (changedHere || (s && s.remote === r.updated_at && local)) continue;
      const at = Date.now();
      putLocalProject(r.language, { id: r.id, name: r.name }, r.code, at);
      synced[r.id] = { at, remote: r.updated_at, name: r.name };
      pulled.push(r.id);
    }
    // Deleted on another computer (and not changed here since).
    for (const lang of LANG_IDS) {
      for (const p of listProjects(lang)) {
        const s = synced[p.id];
        if (
          s &&
          !seen.has(p.id) &&
          savedAt(p.id) <= s.at &&
          p.name === s.name
        ) {
          removeLocalProject(lang, p.id);
          delete synced[p.id];
        }
      }
    }
    setJSON(SYNCED, synced);
    if (pulled.length)
      window.dispatchEvent(
        new CustomEvent(PROGRAMS_PULLED, { detail: pulled }),
      );
  }

  for (const lang of LANG_IDS) {
    for (const p of listProjects(lang)) {
      const s = synced[p.id];
      const at = savedAt(p.id);
      if (s && at <= s.at && p.name === s.name) continue;
      try {
        const out = await api<RemoteProgram>(
          `/api/programs/${encodeURIComponent(p.id)}`,
          {
            method: "PUT",
            body: { language: lang, name: p.name, code: codeOf(p.id) },
          },
        );
        synced[p.id] = { at, remote: out.updated_at, name: p.name };
        setJSON(SYNCED, synced);
      } catch (e) {
        if (!(e instanceof ApiError) || e.status === 0) throw e; // offline: try again later
        // Refused (e.g. 50 programs already): keep it in this browser.
      }
    }
  }
}

/** Remember a program deleted here, so it is deleted from the account too. */
export function startProgramSync(): () => void {
  const onDelete = (e: Event) => {
    if (!syncs()) return;
    const id = String((e as CustomEvent).detail);
    setJSON(DELETES, [...new Set([...getJSON<string[]>(DELETES, []), id])]);
    void syncPrograms();
  };
  window.addEventListener(PROJECT_DELETED, onDelete);
  const timer = window.setInterval(() => void syncPrograms(), 8000);
  const onHide = () =>
    document.visibilityState === "hidden" && void syncPrograms();
  document.addEventListener("visibilitychange", onHide);
  return () => {
    window.removeEventListener(PROJECT_DELETED, onDelete);
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onHide);
  };
}

/**
 * Log out. Students and personal accounts: save to the account first, then remove their
 * programs, stars and badges from this browser, so the next person on a shared lab computer
 * starts clean. (The unnamed program stays: it never belonged to the account.)
 */
let pendingSignOut: Promise<void> = Promise.resolve();

/** Resolves once any logout still saving in the background has finished (call before logging in). */
export function signOutDone(): Promise<void> {
  return pendingSignOut;
}

export function signOut(opts: { flush?: boolean } = {}): Promise<void> {
  pendingSignOut = pendingSignOut.then(() => doSignOut(opts));
  return pendingSignOut;
}

async function doSignOut(opts: { flush?: boolean }): Promise<void> {
  const s = getSession();
  if (s && (s.role === "learner" || s.role === "student")) {
    const flush =
      opts.flush === false
        ? Promise.resolve()
        : Promise.allSettled([
            syncPrograms(),
            api("/api/progress", { method: "PUT", body: getProgress() }),
          ]);
    await Promise.race([flush, new Promise((r) => setTimeout(r, 4000))]);
    const synced = getSynced();
    for (const lang of LANG_IDS)
      for (const p of listProjects(lang))
        if (synced[p.id]) removeLocalProject(lang as LangId, p.id);
    safeRemove(SYNCED);
    safeRemove(DELETES);
    resetProgress();
  }
  setSession(null);
}
