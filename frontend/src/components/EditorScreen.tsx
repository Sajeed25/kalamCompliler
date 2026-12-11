import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import CodeEditor, { type CodeEditorApi } from "./CodeEditor";
import OutputPanel, { type RunStatus, type Segment } from "./OutputPanel";
import TurtleCanvas, { type TurtleCanvasHandle } from "./TurtleCanvas";
import ErrorCard from "./ErrorCard";
import ExamplesDialog from "./ExamplesDialog";
import Modal from "./Modal";
import Mascot from "./Mascot";
import ShareButton from "./ShareButton";
import StepPlayer from "./StepPlayer";
import { unpackCode } from "../lib/shareLink";
import { LANGUAGES, langFromFileName, type LangId } from "../languages";
import { getRunner, type RunResult } from "../runners";
import type { ProgramError, TraceStep } from "../runners/types";
import { explainError, explainWarnings, type Explanation } from "../explainer/explain";
import { EXAMPLES, getExample, localized, type Example } from "../examples";
import { getJSON, setJSON } from "../lib/storage";
import { downloadText, cleanFileName, MAX_OPEN_BYTES } from "../lib/files";
import { CLIENT_LIMITS } from "../config";
import { recordRun, BADGES, type BadgeId } from "../lib/progress";
import { useSettings } from "../lib/settings";
import { navigate, routeQuery } from "../lib/router";
import { findActivity, type Activity } from "../activities";
import ProjectsDialog from "./ProjectsDialog";
import { createProject, currentProject, projectKey, projectName, setCurrentProject } from "../lib/projects";
import { PROGRAMS_PULLED } from "../lib/programSync";
import { LangIcon } from "./Icon";
import { useSession } from "../lib/auth";
import { useMediaQuery } from "../lib/useMediaQuery";
import UiIcon, { type UiIconName } from "./UiIcon";

interface Workspace {
  code: string;
  exampleId: string | null;
  savedAt?: number;
}

export function workspaceKey(lang: LangId): string {
  return `kalam:code:${lang}`;
}

export function saveWorkspace(key: string, ws: Workspace): void {
  setJSON(key, { ...ws, savedAt: Date.now() });
}

/** Width of the code panel next to the output, as a fraction (desktop only). */
const LAYOUT_KEY = "kalam:layout";
const SPLIT_DEFAULT = 0.56;
const clampSplit = (v: number) => (Number.isFinite(v) ? Math.min(0.75, Math.max(0.3, v)) : SPLIT_DEFAULT);
const MOD_KEY = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

interface Props {
  lang: LangId;
  /** localStorage key for autosave. */
  storageKey?: string;
  /** Code to start with when nothing is saved yet. */
  starterCode?: string;
  /** Extra panel shown above the output (e.g. assignment instructions). */
  sidePanel?: (api: { code: string }) => ReactNode;
  /** Hide the examples library (assignments). */
  hideExamples?: boolean;
  headerExtra?: ReactNode;
  /** Exam mode: no pasting, no opening files. */
  blockPaste?: boolean;
}

export default function EditorScreen({ lang, storageKey, starterCode, sidePanel, hideExamples, headerExtra, blockPaste }: Props) {
  const { t, i18n } = useTranslation();
  const settings = useSettings();
  const info = LANGUAGES[lang];
  // Named program open from "My programs" (null = the unnamed program). Opening an activity or
  // a link with code goes back to the unnamed program so a saved one is never overwritten.
  const [projectId, setProjectId] = useState<string | null>(() => {
    if (storageKey) return null;
    const q = routeQuery();
    if (q.has("activity") || q.has("code")) {
      setCurrentProject(lang, null);
      return null;
    }
    return currentProject(lang);
  });
  const key = storageKey ?? (projectId ? projectKey(projectId) : workspaceKey(lang));
  // A newer copy of the open program came from the user's account: show it.
  const [pulls, setPulls] = useState(0);
  useEffect(() => {
    const onPull = (e: Event) => {
      if (projectId && (e as CustomEvent<string[]>).detail.includes(projectId)) setPulls((n) => n + 1);
    };
    window.addEventListener(PROGRAMS_PULLED, onPull);
    return () => window.removeEventListener(PROGRAMS_PULLED, onPull);
  }, [projectId]);
  const session = useSession();
  const accountName = session?.role === "learner" || session?.role === "student" ? session.name : null;
  const openProjectName = projectName(lang, projectId);

  const initial = useMemo<Workspace>(() => {
    const saved = getJSON<Workspace | null>(key, null);
    if (saved?.code != null) return saved;
    if (starterCode != null) return { code: starterCode, exampleId: null };
    const ex = EXAMPLES[lang][0];
    return { code: ex.code, exampleId: ex.id };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, lang, starterCode, pulls]);

  const [code, setCode] = useState(initial.code);
  const [exampleId, setExampleId] = useState<string | null>(initial.exampleId);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [waiting, setWaiting] = useState(false);
  const [inputAlwaysOpen, setInputAlwaysOpen] = useState(false);
  const [explanation, setExplanation] = useState<{ exp: Explanation; raw: string } | null>(null);
  const [warnings, setWarnings] = useState<Explanation[]>([]);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [timeMs, setTimeMs] = useState<number | undefined>();
  const [showTurtle, setShowTurtle] = useState(false);
  const [longRunning, setLongRunning] = useState(false);
  const [dialog, setDialog] = useState<null | "examples" | "save" | "reset" | "replace" | "projects">(null);
  const [pendingExample, setPendingExample] = useState<Example | null>(null);
  const [fileName, setFileName] = useState("my_program");
  const [flash, setFlash] = useState<string | null>(null);
  const [newBadges, setNewBadges] = useState<BadgeId[]>([]);
  const [mobileTab, setMobileTab] = useState<"code" | "output">("code");
  const [download, setDownload] = useState<{ loaded: number; total: number } | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [trace, setTrace] = useState<{ steps: TraceStep[]; output: string; truncated?: boolean } | null>(null);
  const [stepLine, setStepLine] = useState<number | null>(null);
  const [sharedCode, setSharedCode] = useState<string | null>(null);
  // Workspace chrome (presentation only).
  const [runId, setRunId] = useState(0);
  const [lastError, setLastError] = useState<ProgramError | null>(null);
  const [warningsRaw, setWarningsRaw] = useState<string | undefined>();
  const [inputLines, setInputLines] = useState(0);
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const [expanded, setExpanded] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [split, setSplit] = useState(() => clampSplit(getJSON<{ split?: number }>(LAYOUT_KEY, {}).split ?? SPLIT_DEFAULT));
  const [dragging, setDragging] = useState(false);
  const desktop = useMediaQuery("(min-width: 1024px)");
  const editorApi = useRef<CodeEditorApi | null>(null);
  const mainRef = useRef<HTMLElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  const turtleRef = useRef<TurtleCanvasHandle>(null);
  const outChars = useRef(0);
  const runningRef = useRef(false);
  const lastFailed = useRef(false);
  const usedInput = useRef(false);
  const usedTurtle = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const runner = getRunner(lang);

  const example = exampleId ? EXAMPLES[lang].find((e) => e.id === exampleId) ?? null : null;
  const changedFromExample = example ? example.code.trim() !== code.trim() : true;
  const running = status === "loading" || status === "compiling" || status === "running" || status === "waiting";

  // Reset state when switching language/workspace.
  useEffect(() => {
    setCode(initial.code);
    setExampleId(initial.exampleId);
    setSegments([]);
    setStatus("idle");
    setExplanation(null);
    setWarnings([]);
    setErrorLine(null);
    setShowTurtle(false);
    runner.preload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  // Opened from an activity card (#/code/python?activity=turtle-star): load its example
  // (asking first if the student has their own code) and show the challenge.
  useEffect(() => {
    const a = findActivity(routeQuery().get("activity"));
    if (!a || a.lang !== lang || storageKey) return;
    history.replaceState(null, "", `#/code/${lang}`);
    setActivity(a);
    const ex = getExample(lang, a.exampleId);
    if (initial.exampleId === ex.id) return;
    const ownCode = initial.exampleId === null || EXAMPLES[lang].find((e) => e.id === initial.exampleId)?.code.trim() !== initial.code.trim();
    if (ownCode && initial.code.trim()) {
      setPendingExample(ex);
      setDialog("replace");
    } else {
      setCode(ex.code);
      setExampleId(ex.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  // Opened from a share link that holds the code (#/code/python?code=z....).
  useEffect(() => {
    const packed = routeQuery().get("code");
    if (!packed || storageKey) return;
    history.replaceState(null, "", `#/code/${lang}`);
    void unpackCode(packed).then((text) => {
      if (text == null) return;
      const ownCode = initial.exampleId === null || EXAMPLES[lang].find((e) => e.id === initial.exampleId)?.code.trim() !== initial.code.trim();
      if (!ownCode || !initial.code.trim() || initial.code.trim() === text.trim()) {
        setCode(text);
        setExampleId(null);
      } else setSharedCode(text);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  // Autosave (debounced).
  useEffect(() => {
    const id = window.setTimeout(() => saveWorkspace(key, { code, exampleId }), 400);
    return () => window.clearTimeout(id);
  }, [code, exampleId, key]);

  const showFlash = (text: string) => {
    setFlash(text);
    window.setTimeout(() => setFlash(null), 2500);
  };

  /** Saves what is in the editor now, then opens another program (null = the unnamed one). */
  const switchProject = (id: string | null) => {
    saveWorkspace(key, { code, exampleId });
    setCurrentProject(lang, id);
    setProjectId(id);
    setActivity(null);
    setDialog(null);
  };

  const append = useCallback((k: Segment["k"], text: string) => {
    if (!text) return;
    setSegments((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.k === k) return [...prev.slice(0, -1), { k, t: last.t + text }];
      return [...prev, { k, t: text }];
    });
  }, []);

  const stop = useCallback(() => {
    runner.stop();
    turtleRef.current?.finishNow();
  }, [runner]);

  const run = useCallback(async (traceMode = false) => {
    if (runningRef.current) return;
    runningRef.current = true;
    setTrace(null);
    setStepLine(null);
    let printed = "";
    setSegments([]);
    setExplanation(null);
    setWarnings([]);
    setErrorLine(null);
    setTimeMs(undefined);
    setWaiting(false);
    setInputAlwaysOpen(false);
    setLongRunning(false);
    setNewBadges([]);
    setDownload(null);
    setMobileTab("output");
    setRunId((n) => n + 1);
    setLastError(null);
    setWarningsRaw(undefined);
    setInputLines(0);
    setExpanded(false);
    outChars.current = 0;
    usedInput.current = false;
    usedTurtle.current = false;
    const wantsTurtle = lang === "python" && /\bturtle\b/.test(code);
    setShowTurtle(wantsTurtle);
    turtleRef.current?.reset();

    const longTimer = window.setTimeout(() => setLongRunning(true), CLIENT_LIMITS.longRunHintSeconds * 1000);
    let outputLimitHit = false;

    const result: RunResult = await runner.run(code, (e) => {
      switch (e.type) {
        case "status":
          setStatus(e.status);
          if (e.status !== "loading") setDownload(null);
          break;
        case "progress":
          setDownload({ loaded: e.loaded, total: e.total });
          break;
        case "stdout":
        case "stderr": {
          outChars.current += e.text.length;
          if (outChars.current > CLIENT_LIMITS.maxOutputChars) {
            if (!outputLimitHit) {
              outputLimitHit = true;
              runner.stop();
            }
            return;
          }
          if (e.type === "stdout") printed += e.text;
          append(e.type === "stdout" ? "out" : "err", e.text);
          setWaiting(false);
          setStatus((s) => (s === "waiting" ? "running" : s));
          break;
        }
        case "input-request":
          usedInput.current = true;
          if (lang === "python" || e.type === "input-request") {
            setWaiting(true);
            setStatus("waiting");
          }
          if (lang !== "python") setInputAlwaysOpen(true);
          window.clearTimeout(longTimer);
          setLongRunning(false);
          break;
        case "turtle":
          usedTurtle.current = true;
          setShowTurtle(true);
          if (settings.fastTurtle) {
            turtleRef.current?.push(e.ops.map((op) => ("v" in op && op.o === "speed" ? { ...op, v: 0 } : op)));
          } else turtleRef.current?.push(e.ops);
          break;
      }
    }, traceMode ? { trace: true } : undefined);

    window.clearTimeout(longTimer);
    runningRef.current = false;
    if (traceMode && result.trace?.length) setTrace({ steps: result.trace, output: printed, truncated: result.truncated });
    setDownload(null);
    setWaiting(false);
    setInputAlwaysOpen(false);
    setLongRunning(false);
    setTimeMs(result.timeMs);

    let finalResult = result;
    if (outputLimitHit) {
      finalResult = { ok: false, error: { kind: "output-limit", message: "output limit", raw: `Output was longer than ${CLIENT_LIMITS.maxOutputChars} characters.` } };
    }
    const compileWarnings = (result as RunResult & { warnings?: string }).warnings;
    if (compileWarnings) {
      setWarnings(explainWarnings(compileWarnings));
      setWarningsRaw(compileWarnings);
    }

    if (finalResult.ok) {
      setStatus("done");
      const earned = recordRun({
        lang,
        ok: true,
        exampleId,
        changed: changedFromExample,
        usedTurtle: usedTurtle.current,
        usedInput: usedInput.current,
        previousFailed: lastFailed.current,
      });
      setNewBadges(earned);
      lastFailed.current = false;
    } else if (finalResult.stopped) {
      setStatus("stopped");
      append("sys", `\n${t("output.stoppedNote")}\n`);
    } else if (finalResult.error) {
      setStatus("error");
      setLastError(finalResult.error);
      const exp = explainError(lang, finalResult.error, code);
      setExplanation({ exp, raw: finalResult.error.raw || finalResult.error.message });
      if (exp.line) setErrorLine(exp.line);
      lastFailed.current = finalResult.error.kind !== "system";
      recordRun({ lang, ok: false, exampleId, changed: changedFromExample, usedTurtle: false, usedInput: false, previousFailed: false });
    }
  }, [append, changedFromExample, code, exampleId, lang, runner, settings.fastTurtle, t]);

  const sendInput = (line: string) => {
    append("in", line + "\n");
    setWaiting(false);
    setStatus("running");
    setInputLines((n) => n + 1);
    runner.sendInput(line);
  };

  const clearOutput = () => {
    if (running) return;
    setSegments([]);
    setExplanation(null);
    setWarnings([]);
    setErrorLine(null);
    setStatus("idle");
    setShowTurtle(false);
    setNewBadges([]);
    setTrace(null);
    setStepLine(null);
    setLastError(null);
    setWarningsRaw(undefined);
    setInputLines(0);
    turtleRef.current?.reset();
  };

  const loadExample = (ex: Example) => {
    setCode(ex.code);
    setExampleId(ex.id);
    clearOutput();
    setDialog(null);
    setPendingExample(null);
  };

  const pickExample = (ex: Example) => {
    if (changedFromExample && code.trim() !== "") {
      setPendingExample(ex);
      setDialog("replace");
    } else loadExample(ex);
  };

  const openFile = async (file: File) => {
    if (file.size > MAX_OPEN_BYTES) {
      alert(t("files.tooBig"));
      return;
    }
    const text = await file.text();
    const fileLang = langFromFileName(file.name) ?? lang;
    if (fileLang !== lang && !storageKey) {
      saveWorkspace(workspaceKey(fileLang), { code: text, exampleId: null });
      navigate(`/code/${fileLang}`);
      return;
    }
    setCode(text);
    setExampleId(null);
    setFileName(cleanFileName(file.name));
    clearOutput();
  };

  useEffect(() => {
    // Ctrl+Enter anywhere on the page (not just inside the editor), Escape to stop.
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        void run();
      } else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "s") {
        // Ctrl/⌘+S opens the same Save dialog as the Save button (instead of saving the web page).
        e.preventDefault();
        setDialog("save");
      } else if (e.key === "Escape" && expanded && !e.defaultPrevented) {
        setExpanded(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run, expanded]);

  // Remember the editor/output split.
  useEffect(() => {
    const id = window.setTimeout(() => setJSON(LAYOUT_KEY, { split }), 300);
    return () => window.clearTimeout(id);
  }, [split]);

  // Close the "More" menu on an outside click or Escape.
  useEffect(() => {
    if (!moreOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !moreRef.current?.contains(e.target as Node)) setMoreOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [moreOpen]);
  useEffect(() => {
    if (!desktop) setExpanded(false);
    else setMoreOpen(false);
  }, [desktop]);

  const copyCode = () => {
    void navigator.clipboard?.writeText(code).then(() => showFlash(t("toolbar.copied")));
  };

  const splitFromPointer = (clientX: number) => {
    const el = mainRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const rtl = document.documentElement.dir === "rtl";
    setSplit(clampSplit((rtl ? r.right - clientX : clientX - r.left) / r.width));
  };

  useEffect(() => () => runner.stop(), [runner]);

  const mascot = useMemo(() => {
    if (status === "done") return { mood: "party" as const, text: t("mascot.success") };
    if (status === "error") return { mood: "think" as const, text: t("mascot.error") };
    if (status === "waiting") return { mood: "happy" as const, text: t("mascot.waiting") };
    return null;
  }, [status, t]);

  const fileLabel = `${cleanFileName(fileName)}.${info.ext}`;
  const canReset = !!example || starterCode != null;

  /** Program tools: in the side rail on desktop, in the "More" menu on smaller screens. */
  const tools: { id: string; icon: UiIconName; label: string; testId: string; onClick?: () => void; href?: string }[] = [
    ...(!storageKey ? [{ id: "projects", icon: "folder" as const, label: t("toolbar.projects"), testId: "projects-button", onClick: () => setDialog("projects") }] : []),
    ...(!hideExamples ? [{ id: "examples", icon: "book" as const, label: t("toolbar.examples"), testId: "examples-button", onClick: () => setDialog("examples") }] : []),
    ...(!blockPaste ? [{ id: "open", icon: "upload" as const, label: t("toolbar.open"), testId: "open-button", onClick: () => fileInput.current?.click() }] : []),
    { id: "save", icon: "download" as const, label: t("toolbar.save"), testId: "save-button", onClick: () => setDialog("save") },
    ...(!blockPaste ? [{ id: "cheatsheet", icon: "sheet" as const, label: t("toolbar.cheatsheet"), testId: "cheatsheet-button", href: `#/cheatsheet/${lang}` }] : []),
  ];

  const fileInputEl = (
    <input
      ref={fileInput}
      type="file"
      className="hidden"
      accept={info.openExts.map((e) => "." + e).join(",") + ",.py,.c,.cpp,.java,.js"}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) void openFile(f);
        e.target.value = "";
      }}
    />
  );

  const rail = (
    <nav className="rail flex w-[88px] shrink-0 flex-col gap-1 overflow-y-auto p-2" aria-label={t("toolbar.files")}>
      {tools.map((tool) =>
        tool.href ? (
          <a key={tool.id} className="rail-item" href={tool.href} data-testid={tool.testId}>
            <UiIcon name={tool.icon} size={22} />
            <span>{tool.label}</span>
          </a>
        ) : (
          <button key={tool.id} className="rail-item" onClick={tool.onClick} data-testid={tool.testId}>
            <UiIcon name={tool.icon} size={22} />
            <span>{tool.label}</span>
          </button>
        ),
      )}
    </nav>
  );

  const moreMenu = (
    <div className="relative" ref={moreRef}>
      <button className="btn btn-compact" aria-haspopup="menu" aria-expanded={moreOpen} onClick={() => setMoreOpen((o) => !o)} data-testid="more-button">
        <UiIcon name="more" size={18} />
        <span className="sr-only sm:not-sr-only">{t("toolbar.more")}</span>
      </button>
      {moreOpen && (
        <div
          role="menu"
          aria-label={t("toolbar.more")}
          className="menu absolute end-0 z-40 mt-2 w-[min(80vw,260px)] p-1.5"
          ref={(el) => el?.querySelector<HTMLElement>("[role=menuitem]")?.focus()}
          onKeyDown={(e) => {
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]"));
            const i = items.indexOf(document.activeElement as HTMLElement);
            items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
          }}
        >
          {tools.map((tool) =>
            tool.href ? (
              <a key={tool.id} role="menuitem" className="menu-item no-underline" href={tool.href} data-testid={tool.testId} onClick={() => setMoreOpen(false)}>
                <UiIcon name={tool.icon} /> {tool.label}
              </a>
            ) : (
              <button
                key={tool.id}
                role="menuitem"
                className="menu-item"
                data-testid={tool.testId}
                onClick={() => {
                  setMoreOpen(false);
                  tool.onClick?.();
                }}
              >
                <UiIcon name={tool.icon} /> {tool.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label={t("toolbar.label")}>
      {running ? (
        <button className="btn btn-stop btn-compact min-w-24 px-4" onClick={stop} data-testid="stop-button">
          <UiIcon name="stop" size={18} /> {t("toolbar.stop")}
        </button>
      ) : (
        <button className="btn btn-run btn-compact min-w-24 px-4" onClick={() => void run()} data-testid="run-button" title={`${MOD_KEY} + Enter`}>
          <UiIcon name="play" size={18} /> {t("toolbar.run")}
          <span className="kbd ms-1 hidden lg:inline-flex" aria-hidden="true">
            {MOD_KEY} ↵
          </span>
        </button>
      )}
      {lang === "python" && !blockPaste && (
        <button className="btn btn-compact" onClick={() => void run(true)} disabled={running} data-testid="step-button" title={t("step.help")}>
          <UiIcon name="steps" size={18} /> <span className="sr-only sm:not-sr-only">{t("toolbar.step")}</span>
        </button>
      )}
      <span className="mx-0.5 hidden h-6 w-px sm:block" style={{ background: "var(--border-strong)" }} aria-hidden="true" />
      {canReset && (
        <button className="btn btn-compact" onClick={() => setDialog("reset")} disabled={!changedFromExample && !!example} data-testid="reset-button">
          <UiIcon name="reset" size={18} /> <span className="sr-only sm:not-sr-only">{t(example ? "toolbar.reset" : "toolbar.resetStarter")}</span>
        </button>
      )}
      {!blockPaste && <ShareButton lang={lang} code={code} compact />}
      {!desktop && moreMenu}
      {fileInputEl}
    </div>
  );

  const iconBtn = (icon: UiIconName, label: string, onClick: () => void, testId: string, pressed?: boolean) => (
    <button className="btn btn-ghost btn-compact btn-icon" onClick={onClick} aria-label={label} title={label} data-testid={testId} aria-pressed={pressed}>
      <UiIcon name={icon} size={18} />
    </button>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Header>
        <span className="hidden items-center gap-2 rounded-lg px-2.5 py-1 font-bold sm:flex" style={{ background: "var(--surface-2)", border: "1px solid var(--border)" }}>
          <LangIcon id={lang} size={24} />
          <span dir="ltr">{info.name}</span>
        </span>
        {openProjectName && (
          <span className="flex min-w-0 items-center gap-1.5 truncate font-bold" data-testid="project-title">
            <UiIcon name="folder" size={18} /> {openProjectName}
          </span>
        )}
        {example && !storageKey && !openProjectName && (
          <span className="muted hidden truncate md:inline" data-testid="example-title">
            📄 {localized(example.title, i18n.language)}
          </span>
        )}
        {headerExtra}
      </Header>

      <div className="flex min-h-0 flex-1">
        {desktop && rail}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="px-3 pt-3 sm:px-4">{toolbar}</div>

          {/* On small screens: switch between the code and the output. */}
          <div className="segmented mx-3 mt-3 lg:hidden" role="tablist" aria-label={t("toolbar.label")}>
            <button role="tab" aria-selected={mobileTab === "code"} onClick={() => setMobileTab("code")} data-testid="tab-code">
              <UiIcon name="file" size={18} /> {t("layout.code")}
            </button>
            <button role="tab" aria-selected={mobileTab === "output"} onClick={() => setMobileTab("output")} data-testid="tab-output">
              <UiIcon name="terminal" size={18} /> {t("layout.output")}
              {status === "waiting" && <span aria-hidden="true"> ⌨️</span>}
              {status === "error" && <span className="inline-block h-2 w-2 rounded-full" style={{ background: "var(--danger)" }} aria-hidden="true" />}
            </button>
          </div>

          <main
            ref={mainRef}
            className="grid min-h-0 flex-1 gap-3 p-3 sm:p-4 lg:gap-0"
            style={desktop ? { gridTemplateColumns: expanded ? "minmax(0,1fr)" : `minmax(0,${split}fr) 12px minmax(0,${1 - split}fr)` } : undefined}
          >
            <section className={`${mobileTab === "code" ? "flex" : "hidden"} panel min-h-[45vh] flex-col overflow-hidden lg:flex lg:min-h-0`} aria-label={t("editor.label")}>
              <div className="panel-head justify-between pe-1" style={{ background: "var(--editor-gutter-bg)" }}>
                <div className="flex min-w-0 items-center gap-2 px-2 text-sm font-bold">
                  <LangIcon id={lang} size={18} />
                  <span dir="ltr" className="truncate" data-testid="editor-file-name">
                    {fileLabel}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  {iconBtn("search", t("editor.search"), () => editorApi.current?.openSearch(), "search-button")}
                  {iconBtn("copy", t("toolbar.copy"), copyCode, "copy-code")}
                  {desktop && iconBtn(expanded ? "collapse" : "expand", t(expanded ? "editor.collapse" : "editor.expand"), () => setExpanded((x) => !x), "expand-button", expanded)}
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <CodeEditor
                  value={code}
                  lang={lang}
                  onChange={setCode}
                  onRun={() => void run()}
                  errorLine={errorLine}
                  blockPaste={blockPaste}
                  stepLine={stepLine}
                  ariaLabel={t("editor.aria", { lang: info.name })}
                  onCursor={(line, col) => setCursor({ line, col })}
                  apiRef={editorApi}
                />
              </div>
              <div className="muted flex items-center justify-between gap-3 px-3 py-1 text-[13px]" style={{ background: "var(--editor-gutter-bg)", borderTop: "1px solid var(--border)" }}>
                <span className="flex min-w-0 items-center gap-1.5 truncate">
                  <UiIcon name="check" size={14} /> {t("editor.autosaved")}
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span dir="ltr" data-testid="cursor-pos">
                    {t("editor.position", { line: cursor.line, col: cursor.col })}
                  </span>
                  <span className="hidden sm:inline">{t("editor.spaces")}</span>
                  <span className="hidden md:inline" dir="ltr">
                    {info.name}
                  </span>
                </span>
              </div>
            </section>

            {desktop && !expanded && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label={t("layout.resize")}
                aria-valuemin={30}
                aria-valuemax={75}
                aria-valuenow={Math.round(split * 100)}
                tabIndex={0}
                className={`split-handle ${dragging ? "is-dragging" : ""}`}
                data-testid="split-handle"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDragging(true);
                }}
                onPointerMove={(e) => {
                  if (dragging) splitFromPointer(e.clientX);
                }}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                onDoubleClick={() => setSplit(SPLIT_DEFAULT)}
                onKeyDown={(e) => {
                  const rtl = document.documentElement.dir === "rtl";
                  const step = e.key === "ArrowRight" ? 0.02 : e.key === "ArrowLeft" ? -0.02 : 0;
                  if (step) {
                    e.preventDefault();
                    setSplit((v) => clampSplit(v + (rtl ? -step : step)));
                  } else if (e.key === "Home" || e.key === "End") {
                    e.preventDefault();
                    setSplit(e.key === "Home" ? 0.3 : 0.75);
                  }
                }}
              />
            )}

            <div className={`${mobileTab === "output" ? "flex" : "hidden"} min-h-[45vh] flex-col gap-3 lg:min-h-0 ${expanded ? "lg:hidden" : "lg:flex"}`}>
              {sidePanel?.({ code })}
              {activity && (
                <section className="card flex shrink-0 items-start gap-3 p-3" style={{ borderInlineStart: "6px solid var(--brand-orange)", background: "var(--tip-bg)" }} aria-label={t("activities.challenge")} data-testid="activity-challenge">
                  <span className="text-3xl" aria-hidden="true">
                    {activity.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold">
                      🎯 {t("activities.challenge")}: {localized(activity.title, i18n.language)}
                    </div>
                    <p className="leading-snug">{localized(activity.challenge, i18n.language)}</p>
                  </div>
                  <button className="btn" onClick={() => setActivity(null)}>
                    ✓ {t("activities.done")}
                  </button>
                </section>
              )}
              <div className="min-h-0 flex-1">
                <OutputPanel
                  segments={segments}
                  status={status}
                  waitingForInput={waiting}
                  inputAlwaysOpen={inputAlwaysOpen}
                  onSubmitInput={sendInput}
                  timeMs={timeMs}
                  longRunning={longRunning}
                  onStop={stop}
                  runId={runId}
                  onClear={clearOutput}
                  clearDisabled={running}
                  details={{ langName: info.name, error: lastError, warningsRaw, warningCount: warnings.length, inputLines }}
                >
                  {trace && (
                    <StepPlayer
                      steps={trace.steps}
                      output={trace.output}
                      truncated={trace.truncated}
                      onLine={setStepLine}
                      onClose={() => {
                        setTrace(null);
                        setStepLine(null);
                      }}
                    />
                  )}
                  {download && status === "loading" && (
                    <div className="mb-3 rounded-xl p-3" style={{ background: "var(--tip-bg)" }} role="status" data-testid="download-progress">
                      <div className="mb-2">
                        📦 {t(lang === "java" ? "output.downloadingJava" : "output.downloadingCompiler", { percent: Math.min(100, Math.round((download.loaded / Math.max(1, download.total)) * 100)), mb: Math.round(download.total / 1e6) })}
                      </div>
                      <div className="h-3 overflow-hidden rounded-full" style={{ background: "var(--surface-2)" }}>
                        <div className="h-full rounded-full transition-all"  style={{ background: "var(--brand-sky)", width: `${Math.min(100, (download.loaded / Math.max(1, download.total)) * 100)}%` }} />
                      </div>
                    </div>
                  )}
                  <div className={showTurtle ? "mt-3" : "hidden"}>
                    <TurtleCanvas ref={turtleRef} label={t("output.turtleCanvas")} />
                  </div>
                  {explanation && (
                    <ErrorCard
                      exp={explanation.exp}
                      raw={explanation.raw}
                      onShowLine={(line) => {
                        setErrorLine(null);
                        setMobileTab("code");
                        requestAnimationFrame(() => setErrorLine(line));
                      }}
                    />
                  )}
                  {warnings.map((w, i) => (
                    <div key={i} className="mt-3 rounded-xl p-3" style={{ background: "var(--tip-bg)" }}>
                      💡 {t(`errors.${w.id}`, w.params)} {w.line ? <span className="muted">({t("error.line", { line: w.line })})</span> : null}
                    </div>
                  ))}
                  {newBadges.length > 0 && (
                    <div className="mt-3 rounded-2xl p-3" style={{ background: "var(--success-bg)" }} role="status" data-testid="badge-toast">
                      <strong>🏅 {t("badges.newBadge")}</strong>{" "}
                      {newBadges.map((b) => (
                        <span key={b} className="me-2 inline-block">
                          {BADGES.find((x) => x.id === b)?.emoji} {t(`badges.items.${b}.name`)}
                        </span>
                      ))}
                    </div>
                  )}
                  {mascot && (
                    <div className="mt-4">
                      <Mascot text={mascot.text} mood={mascot.mood} />
                    </div>
                  )}
                </OutputPanel>
              </div>
            </div>
          </main>
        </div>
      </div>

      {dialog === "projects" && (
        <ProjectsDialog
          lang={lang}
          current={projectId}
          accountName={accountName}
          onOpen={switchProject}
          onKeep={(name) => {
            const p = createProject(lang, name, code, exampleId);
            if (p) {
              switchProject(p.id);
              showFlash(t("projects.kept", { name: p.name }));
            }
          }}
          onNew={(name) => {
            const ex = EXAMPLES[lang][0];
            const p = createProject(lang, name, ex.code, ex.id);
            if (p) switchProject(p.id);
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === "examples" && <ExamplesDialog lang={lang} currentId={exampleId} onPick={pickExample} onClose={() => setDialog(null)} />}

      {dialog === "replace" && pendingExample && (
        <Modal title={t("examples.replaceTitle")} onClose={() => setDialog(null)}>
          <p className="mb-4">{t("examples.replaceText")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button className="btn" onClick={() => setDialog(null)}>
              {t("common.cancel")}
            </button>
            <button
              className="btn"
              onClick={() => {
                downloadText(`${cleanFileName(fileName)}.${info.ext}`, code);
                loadExample(pendingExample);
              }}
            >
              💾 {t("examples.saveThenOpen")}
            </button>
            <button className="btn btn-primary" onClick={() => loadExample(pendingExample)} data-testid="confirm-replace">
              {t("examples.openAnyway")}
            </button>
          </div>
        </Modal>
      )}

      {sharedCode != null && (
        <Modal title={`🔗 ${t("share.openTitle")}`} onClose={() => setSharedCode(null)}>
          <p className="mb-4">{t("share.openText")}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button className="btn" onClick={() => setSharedCode(null)}>
              {t("common.cancel")}
            </button>
            <button
              className="btn"
              onClick={() => {
                downloadText(`${cleanFileName(fileName)}.${info.ext}`, code);
                setCode(sharedCode);
                setExampleId(null);
                setSharedCode(null);
              }}
            >
              💾 {t("examples.saveThenOpen")}
            </button>
            <button
              className="btn btn-primary"
              data-testid="open-shared"
              onClick={() => {
                setCode(sharedCode);
                setExampleId(null);
                setSharedCode(null);
              }}
            >
              {t("examples.openAnyway")}
            </button>
          </div>
        </Modal>
      )}

      {dialog === "reset" && (
        <Modal title={t("reset.title")} onClose={() => setDialog(null)}>
          <p className="mb-4">{t("reset.text")}</p>
          <div className="flex justify-end gap-2">
            <button className="btn" onClick={() => setDialog(null)}>
              {t("common.cancel")}
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                if (example) loadExample(getExample(lang, exampleId));
                else if (starterCode != null) {
                  setCode(starterCode);
                  clearOutput();
                  setDialog(null);
                }
              }}
            >
              ↺ {t("reset.confirm")}
            </button>
          </div>
        </Modal>
      )}

      {dialog === "save" && (
        <Modal title={`💾 ${t("files.saveTitle")}`} onClose={() => setDialog(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              downloadText(`${cleanFileName(fileName)}.${info.ext}`, code);
              showFlash(t("files.saved"));
              setDialog(null);
            }}
          >
            <label htmlFor="file-name" className="mb-1 block font-bold">
              {t("files.nameLabel")}
            </label>
            <div className="flex items-center gap-2">
              <input id="file-name" className="field" value={fileName} onChange={(e) => setFileName(e.target.value)} autoFocus />
              <span className="font-bold">.{info.ext}</span>
            </div>
            <p className="muted mt-3 text-[15px]">{t("files.saveHelp")}</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" className="btn" onClick={() => setDialog(null)}>
                {t("common.cancel")}
              </button>
              <button type="submit" className="btn btn-primary">
                ⬇️ {t("files.download")}
              </button>
            </div>
          </form>
        </Modal>
      )}
      {flash && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-3 font-bold shadow-lg" style={{ background: "var(--success-bg)" }} role="status" data-testid="flash">
          ✅ {flash}
        </div>
      )}
    </div>
  );
}
