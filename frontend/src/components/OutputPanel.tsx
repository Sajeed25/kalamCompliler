import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { ProgramError } from "../runners/types";
import UiIcon from "./UiIcon";

export interface Segment {
  k: "out" | "err" | "in" | "sys";
  t: string;
}

export type RunStatus = "idle" | "loading" | "compiling" | "running" | "waiting" | "done" | "error" | "stopped";

/** Facts about the last run, shown as they are (nothing here is rewritten). */
export interface RunDetails {
  langName: string;
  error?: ProgramError | null;
  /** Compiler warnings exactly as the compiler printed them. */
  warningsRaw?: string;
  warningCount: number;
  inputLines: number;
}

interface Props {
  segments: Segment[];
  status: RunStatus;
  waitingForInput: boolean;
  /** For C/C++ on servers that can't detect input waits: keep the box open while running. */
  inputAlwaysOpen: boolean;
  onSubmitInput: (line: string) => void;
  timeMs?: number;
  children?: ReactNode; // turtle canvas, error card, celebrations
  longRunning: boolean;
  onStop: () => void;
  /** Bumped on every Run so the console tab comes back to the front. */
  runId?: number;
  details?: RunDetails;
  onClear?: () => void;
  clearDisabled?: boolean;
  /** Small spaces (embed widget, Blocks stage): just the console, no tabs. */
  simple?: boolean;
}

const STATUS_TONE: Record<RunStatus, string> = {
  idle: "var(--muted)",
  loading: "var(--accent)",
  compiling: "var(--accent)",
  running: "var(--accent)",
  waiting: "var(--warn)",
  done: "var(--success)",
  error: "var(--danger)",
  stopped: "var(--warn)",
};

type Tab = "console" | "problems" | "info";
const TABS: Tab[] = ["console", "problems", "info"];

export default function OutputPanel({ segments, status, waitingForInput, inputAlwaysOpen, onSubmitInput, timeMs, children, longRunning, onStop, runId, details, onClear, clearDisabled, simple }: Props) {
  const { t } = useTranslation();
  const [value, setValue] = useState("");
  const [tab, setTab] = useState<Tab>("console");
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ console: null, problems: null, info: null });
  const showInput = waitingForInput || (inputAlwaysOpen && (status === "running" || status === "waiting"));

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [segments, showInput, children]);

  // A new run, or the program asking for input, always shows the console.
  useEffect(() => {
    setTab("console");
  }, [runId]);
  useEffect(() => {
    if (waitingForInput) {
      setTab("console");
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [waitingForInput]);

  const submit = () => {
    onSubmitInput(value);
    setValue("");
  };

  const empty = segments.length === 0 && status === "idle";
  const stderr = segments
    .filter((s) => s.k === "err")
    .map((s) => s.t)
    .join("");
  const error = details?.error ?? null;
  const problemCount = (error ? 1 : 0) + (details?.warningCount ?? 0);
  const outChars = segments.reduce((n, s) => (s.k === "out" || s.k === "err" ? n + s.t.length : n), 0);

  const copyOutput = () => {
    const text = segments.map((s) => s.t).join("");
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = TABS.indexOf(tab);
    const rtl = document.documentElement.dir === "rtl";
    let next = -1;
    if (e.key === (rtl ? "ArrowLeft" : "ArrowRight")) next = (i + 1) % TABS.length;
    else if (e.key === (rtl ? "ArrowRight" : "ArrowLeft")) next = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next]);
    tabRefs.current[TABS[next]]?.focus();
  };

  return (
    <section className="panel @container flex h-full min-h-0 flex-col overflow-hidden" aria-labelledby="output-title">
      <h2 id="output-title" className="sr-only">
        {t("output.title")}
      </h2>
      <div className="panel-head justify-between pe-1">
        {simple ? (
          <div className="flex items-center gap-2 px-2 font-bold" aria-hidden="true">
            <UiIcon name="terminal" size={18} /> {t("output.title")}
          </div>
        ) : (
        <div className="flex min-w-0 items-end self-stretch overflow-x-auto" role="tablist" aria-label={t("output.title")}>
          {TABS.map((id) => (
            <button
              key={id}
              ref={(el) => {
                tabRefs.current[id] = el;
              }}
              role="tab"
              id={`out-tab-${id}`}
              aria-controls={`out-panel-${id}`}
              aria-selected={tab === id}
              tabIndex={tab === id ? 0 : -1}
              className="tab self-stretch"
              data-testid={`output-tab-${id}`}
              onClick={() => setTab(id)}
              onKeyDown={onTabKey}
            >
              <UiIcon name={id === "console" ? "terminal" : id === "problems" ? "alert" : "info"} size={18} />
              <span className={id === "console" ? undefined : "sr-only @[620px]:not-sr-only"}>{t(`console.${id}`)}</span>
              {id === "problems" && problemCount > 0 && <span className={`count-badge ${error ? "is-error" : ""}`}>{problemCount}</span>}
            </button>
          ))}
        </div>
        )}
        <div className="flex shrink-0 items-center gap-1">
          <div className="flex items-center gap-2 px-2 text-sm font-bold whitespace-nowrap" role="status" aria-live="polite" data-testid="run-status">
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: STATUS_TONE[status] }} />
            <span>{t(`status.${status}`)}</span>
            {status === "done" && timeMs != null && <span className="muted font-normal">({(timeMs / 1000).toFixed(1)}s)</span>}
          </div>
          <button className="btn btn-ghost btn-compact btn-icon" onClick={copyOutput} disabled={segments.length === 0} aria-label={t("console.copy")} title={t("console.copy")} data-testid="copy-output">
            <UiIcon name={copied ? "check" : "copy"} size={18} />
          </button>
          {onClear && (
            <button className="btn btn-ghost btn-compact btn-icon" onClick={onClear} disabled={clearDisabled} aria-label={t("toolbar.clear")} title={t("toolbar.clear")} data-testid="clear-button">
              <UiIcon name="eraser" size={18} />
            </button>
          )}
          <span className="sr-only" aria-live="polite">
            {copied ? t("console.copied") : ""}
          </span>
        </div>
      </div>

      <div
        ref={scrollRef}
        id="out-panel-console"
        role={simple ? undefined : "tabpanel"}
        aria-labelledby={simple ? undefined : "out-tab-console"}
        hidden={!simple && tab !== "console"}
        className="min-h-0 flex-1 overflow-auto p-4"
        style={{ background: "var(--screen-bg)", color: "var(--screen-fg)" }}
      >
        {empty && (
          <div className="muted flex flex-col items-start gap-2 text-[16px]">
            <p>{t("output.empty")}</p>
            <p className={simple ? "hidden" : "hidden text-sm lg:block"}>
              <span className="kbd">Ctrl</span> + <span className="kbd">Enter</span>
            </p>
          </div>
        )}
        {segments.length > 0 && (
          <pre
            dir="ltr"
            className="whitespace-pre-wrap break-words text-left leading-relaxed"
            style={{ fontFamily: "var(--code-font)", fontSize: "calc(var(--code-font-size) * 0.95)" }}
            data-testid="output-text"
            aria-live="polite"
          >
            {segments.map((s, i) => (
              <span
                key={i}
                className={s.k === "in" ? "font-bold" : s.k === "sys" ? "italic" : undefined}
                style={{
                  color: s.k === "in" ? "var(--screen-input)" : s.k === "err" ? "var(--screen-err)" : s.k === "sys" ? "var(--muted)" : undefined,
                }}
              >
                {s.t}
              </span>
            ))}
          </pre>
        )}
        {showInput && (
          <form
            className="mt-2 flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label htmlFor="program-input" className="sr-only">
              {t("output.inputLabel")}
            </label>
            <input
              ref={inputRef}
              id="program-input"
              dir="auto"
              data-testid="program-input"
              className="field min-w-0 flex-1"
              style={{ fontFamily: "var(--code-font)", fontSize: "var(--code-font-size)", borderColor: "var(--screen-input)", borderWidth: 2 }}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={t("output.inputPlaceholder")}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
            />
            <button type="submit" className="btn btn-primary">
              ⏎ {t("output.send")}
            </button>
          </form>
        )}
        {longRunning && (status === "running" || status === "compiling") && !waitingForInput && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl p-3" style={{ background: "var(--tip-bg)" }} role="status">
            <span>{t("output.longRunning")}</span>
            <button className="btn btn-stop" onClick={onStop}>
              <UiIcon name="stop" size={18} /> {t("toolbar.stop")}
            </button>
          </div>
        )}
        {children}
      </div>

      {!simple && (
      <div id="out-panel-problems" role="tabpanel" aria-labelledby="out-tab-problems" hidden={tab !== "problems"} className="min-h-0 flex-1 overflow-auto p-4" data-testid="problems-panel">
        {!error && !stderr && !details?.warningsRaw ? (
          <p className="muted">{t("console.noProblems")}</p>
        ) : (
          <div className="space-y-4">
            {error && (
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="count-badge is-error px-2">{t(`console.kinds.${error.kind}`)}</span>
                  {error.type && (
                    <code dir="ltr" className="font-bold">
                      {error.type}
                    </code>
                  )}
                  {error.line != null && <span className="muted">{t("error.line", { line: error.line })}</span>}
                </div>
                <h3 className="muted mb-1 text-sm font-bold">{t("console.raw")}</h3>
                <pre dir="ltr" className="overflow-auto whitespace-pre-wrap rounded-lg p-3 text-left text-sm" style={{ background: "var(--screen-bg)", color: "var(--screen-err)", fontFamily: "var(--code-font)", border: "1px solid var(--border)" }} data-testid="problems-raw">
                  {error.raw || error.message}
                </pre>
              </div>
            )}
            {stderr && stderr.trim() !== (error?.raw ?? "").trim() && (
              <div>
                <h3 className="muted mb-1 text-sm font-bold">{t("console.stderr")}</h3>
                <pre dir="ltr" className="overflow-auto whitespace-pre-wrap rounded-lg p-3 text-left text-sm" style={{ background: "var(--screen-bg)", color: "var(--screen-err)", fontFamily: "var(--code-font)", border: "1px solid var(--border)" }}>
                  {stderr}
                </pre>
              </div>
            )}
            {details?.warningsRaw && (
              <div>
                <h3 className="muted mb-1 text-sm font-bold">{t("console.warnings")}</h3>
                <pre dir="ltr" className="overflow-auto whitespace-pre-wrap rounded-lg p-3 text-left text-sm" style={{ background: "var(--screen-bg)", color: "var(--warn)", fontFamily: "var(--code-font)", border: "1px solid var(--border)" }}>
                  {details.warningsRaw}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>

      )}
      {!simple && (
      <div id="out-panel-info" role="tabpanel" aria-labelledby="out-tab-info" hidden={tab !== "info"} className="min-h-0 flex-1 overflow-auto p-4" data-testid="info-panel">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="muted">{t("console.status")}</dt>
          <dd className="font-bold">{status === "idle" && segments.length === 0 ? t("console.notRun") : t(`status.${status}`)}</dd>
          <dt className="muted">{t("console.language")}</dt>
          <dd className="font-bold" dir="ltr">
            {details?.langName}
          </dd>
          <dt className="muted">{t("console.time")}</dt>
          <dd className="font-bold" dir="ltr">
            {timeMs != null ? `${(timeMs / 1000).toFixed(2)} s` : "—"}
          </dd>
          <dt className="muted">{t("console.chars")}</dt>
          <dd className="font-bold">{outChars}</dd>
          <dt className="muted">{t("console.input")}</dt>
          <dd className="font-bold">{details?.inputLines ?? 0}</dd>
          {error && (
            <>
              <dt className="muted">{t("console.kind")}</dt>
              <dd className="font-bold">{t(`console.kinds.${error.kind}`)}</dd>
            </>
          )}
        </dl>
      </div>
      )}
    </section>
  );
}
