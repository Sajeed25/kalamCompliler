import type { LangId } from "../languages";
import { getJSON, safeGet, safeRemove, safeSet, setJSON } from "./storage";

/**
 * Saved projects: several named programs per language, kept in this browser (localStorage).
 *
 *   kalam:projects:<lang>  -> [{ id, name, created }]   the list, newest first
 *   kalam:proj:<id>        -> { code, exampleId, savedAt } the program (same shape as the workspace)
 *   kalam:current:<lang>   -> id of the open project; absent = the unnamed workspace (kalam:code:<lang>)
 */
export interface Project {
  id: string;
  name: string;
  created: number;
}

export const MAX_PROJECTS = 50;
export const MAX_NAME = 40;

const listKey = (lang: LangId) => `kalam:projects:${lang}`;
const currentKey = (lang: LangId) => `kalam:current:${lang}`;
export const projectKey = (id: string) => `kalam:proj:${id}`;

export function listProjects(lang: LangId): Project[] {
  const list = getJSON<unknown>(listKey(lang), []);
  if (!Array.isArray(list)) return [];
  return list.filter((p): p is Project => !!p && typeof p.id === "string" && typeof p.name === "string");
}

function saveList(lang: LangId, list: Project[]): void {
  setJSON(listKey(lang), list);
}

export function cleanName(name: string): string {
  return name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
}

/** The open project's id, or null for the unnamed workspace. */
export function currentProject(lang: LangId): string | null {
  const id = safeGet(currentKey(lang));
  return id && listProjects(lang).some((p) => p.id === id) ? id : null;
}

export function setCurrentProject(lang: LangId, id: string | null): void {
  if (id) safeSet(currentKey(lang), id);
  else safeRemove(currentKey(lang));
}

/** Makes a project holding `code`. Returns null when the limit is reached or the name is empty. */
export function createProject(lang: LangId, name: string, code: string, exampleId: string | null = null): Project | null {
  const list = listProjects(lang);
  const clean = cleanName(name);
  if (!clean || list.length >= MAX_PROJECTS) return null;
  const id = `${lang}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const project: Project = { id, name: clean, created: Date.now() };
  setJSON(projectKey(id), { code, exampleId, savedAt: Date.now() });
  saveList(lang, [project, ...list]);
  return project;
}

export function renameProject(lang: LangId, id: string, name: string): boolean {
  const clean = cleanName(name);
  if (!clean) return false;
  saveList(
    lang,
    listProjects(lang).map((p) => (p.id === id ? { ...p, name: clean } : p)),
  );
  return true;
}

export function deleteProject(lang: LangId, id: string): void {
  saveList(
    lang,
    listProjects(lang).filter((p) => p.id !== id),
  );
  safeRemove(projectKey(id));
  if (safeGet(currentKey(lang)) === id) setCurrentProject(lang, null);
}

export function projectSavedAt(id: string): number | undefined {
  return getJSON<{ savedAt?: number } | null>(projectKey(id), null)?.savedAt;
}

export function projectName(lang: LangId, id: string | null): string | null {
  return id ? listProjects(lang).find((p) => p.id === id)?.name ?? null : null;
}
