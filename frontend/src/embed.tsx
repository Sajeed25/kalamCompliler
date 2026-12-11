// The embed widget (embed.html): a small editor with Run, for school websites and LMS pages.
//   <iframe src="https://compile.robokalam.com/embed.html#lang=python&code=z.…&ui=te">
// No accounts, no saving, no badges: the visitor's code stays in this frame.
import { StrictMode, useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { useTranslation } from "react-i18next";
import "./index.css";
import i18n, { ready, setUiLanguage, UI_LANGUAGES, RTL_LANGUAGES } from "./i18n";
import { LANGUAGES, isLangId, type LangId } from "./languages";
import { EXAMPLES } from "./examples";
import { getRunner } from "./runners";
import { explainError, type Explanation } from "./explainer/explain";
import { packCode, packCodeNow, unpackCode } from "./lib/shareLink";
import { CLIENT_LIMITS } from "./config";
import CodeEditor from "./components/CodeEditor";
import OutputPanel, { type RunStatus, type Segment } from "./components/OutputPanel";
import ErrorCard from "./components/ErrorCard";
import TurtleCanvas, { type TurtleCanvasHandle } from "./components/TurtleCanvas";

const params = new URLSearchParams(location.hash.slice(1));
const langParam = params.get("lang");
const LANG: LangId = langParam && isLangId(langParam) ? langParam : "python";
const UI = params.get("ui") ?? "en";
const APP = new URL("./", location.href.split("#")[0]).href;

function Embed({ initialCode }: { initialCode: string }) {
  const { t } = useTranslation();
  const info = LANGUAGES[LANG];
  const runner = getRunner(LANG);
  const [code, setCode] = useState(initialCode);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [status, setStatus] = useState<RunStatus>("idle");
  const [waiting, setWaiting] = useState(false);
  const [explanation, setExplanation] = useState<{ exp: Explanation; raw: string } | null>(null);
  const [noInput, setNoInput] = useState(false);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [showTurtle, setShowTurtle] = useState(false);
  const [open, setOpen] = useState({ href: `${APP}#/code/${LANG}`, code: "" });
  const turtleRef = useRef<TurtleCanvasHandle>(null);
  const runningRef = useRef(false);
  const running = status === "loading" || status === "compiling" || status === "running" || status === "waiting";

  // "Open in Kalam Compiler" carries the visitor's current code.
  useEffect(() => {
    const id = window.setTimeout(() => void packCode(code).then((p) => setOpen({ href: `${APP}#/code/${LANG}?code=${p}`, code })), 300);
    return () => window.clearTimeout(id);
  }, [code]);

  const openHref = open.href;
  // Clicked right after an edit: the short link isn't ready yet, so use a longer one made now.
  const freshLink = (e: MouseEvent<HTMLAnchorElement>) => {
    if (open.code !== code) e.currentTarget.href = `${APP}#/code/${LANG}?code=${packCodeNow(code)}`;
  };

  const append = useCallback((k: Segment["k"], text: string) => {
    setSegments((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.k === k) return [...prev.slice(0, -1), { k, t: last.t + text }];
      return [...prev, { k, t: text }];
    });
  }, []);

  const run = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setSegments([]);
    setExplanation(null);
    setNoInput(false);
    setErrorLine(null);
    setWaiting(false);
    const wantsTurtle = LANG === "python" && /\bturtle\b/.test(code);
    setShowTurtle(wantsTurtle);
    turtleRef.current?.reset();
    let chars = 0;
    let tooMuch = false;
    const result = await runner.run(code, (e) => {
      if (e.type === "status") setStatus(e.status);
      else if (e.type === "stdout" || e.type === "stderr") {
        chars += e.text.length;
        if (chars > CLIENT_LIMITS.maxOutputChars) {
          if (!tooMuch) runner.stop();
          tooMuch = true;
          return;
        }
        append(e.type === "stdout" ? "out" : "err", e.text);
        setWaiting(false);
      } else if (e.type === "input-request") {
        setWaiting(true);
        setStatus("waiting");
      } else if (e.type === "turtle") {
        setShowTurtle(true);
        turtleRef.current?.push(e.ops);
      }
    });
    runningRef.current = false;
    setWaiting(false);
    if (result.ok) setStatus("done");
    else if (result.stopped && !tooMuch) {
      setStatus("stopped");
      append("sys", `\n${t("output.stoppedNote")}\n`);
    } else {
      setStatus("error");
      const err = tooMuch
        ? { kind: "output-limit" as const, message: "output limit", raw: `Output was longer than ${CLIENT_LIMITS.maxOutputChars} characters.` }
        : result.error!;
      if (err.type === "KalamNoInput") {
        setNoInput(true);
        return;
      }
      const exp = explainError(LANG, err, code);
      setExplanation({ exp, raw: err.raw || err.message });
      if (exp.line) setErrorLine(exp.line);
    }
  }, [append, code, runner, t]);

  useEffect(() => {
    runner.preload();
    return () => runner.stop();
  }, [runner]);

  return (
    <div className="flex h-full min-h-0 flex-col" style={{ background: "var(--bg)" }}>
      <div className="flex flex-wrap items-center gap-2 px-2 py-1.5" style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
        <span className="flex items-center gap-1 font-bold">
          <span aria-hidden="true">{info.emoji}</span>
          <span dir="ltr">{info.name}</span>
        </span>
        {running ? (
          <button className="btn btn-stop" onClick={() => { runner.stop(); turtleRef.current?.finishNow(); }} data-testid="stop-button">
            <span aria-hidden="true">⏹</span> {t("toolbar.stop")}
          </button>
        ) : (
          <button className="btn btn-run" onClick={() => void run()} data-testid="run-button" title="Ctrl + Enter">
            <span aria-hidden="true">▶</span> {t("toolbar.run")}
          </button>
        )}
        <a className="ms-auto text-[15px] font-bold" href={openHref} onClick={freshLink} target="_blank" rel="noopener" data-testid="embed-open">
          {t("embed.openFull")} ↗
        </a>
      </div>
      <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
        <div className="min-h-[140px] flex-1 overflow-hidden sm:min-h-0" dir="ltr">
          <CodeEditor value={code} lang={LANG} onChange={setCode} onRun={() => void run()} errorLine={errorLine} ariaLabel={t("editor.aria", { lang: info.name })} />
        </div>
        <div className="flex min-h-[140px] flex-1 flex-col overflow-hidden sm:min-h-0">
          <OutputPanel
            segments={segments}
            status={status}
            waitingForInput={waiting}
            inputAlwaysOpen={false}
            onSubmitInput={(line) => {
              append("in", line + "\n");
              setWaiting(false);
              setStatus("running");
              runner.sendInput(line);
            }}
            longRunning={false}
            onStop={() => runner.stop()}
            simple
          >
            {showTurtle && <TurtleCanvas ref={turtleRef} label={t("output.turtleCanvas")} />}
            {noInput && (
              <p className="card m-2 p-3 font-bold" data-testid="embed-no-input">
                <a href={openHref} onClick={freshLink} target="_blank" rel="noopener">
                  ⌨️ {t("embed.noInput")}
                </a>
              </p>
            )}
            {explanation && <ErrorCard exp={explanation.exp} raw={explanation.raw} />}
          </OutputPanel>
        </div>
      </div>
    </div>
  );
}

async function start() {
  const ui = UI_LANGUAGES.some((l) => l.code === UI) ? UI : "en";
  document.documentElement.lang = ui;
  document.documentElement.dir = RTL_LANGUAGES.has(ui) ? "rtl" : "ltr";
  if (params.get("theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.classList.add("dark");
  }
  await ready;
  await setUiLanguage(ui);
  const packed = params.get("code");
  const code = (packed && (await unpackCode(packed))) ?? EXAMPLES[LANG][0].code;
  document.title = i18n.t("embed.label", { lang: LANGUAGES[LANG].name });
  document.getElementById("root")!.style.height = "100vh";
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <Embed initialCode={code} />
    </StrictMode>,
  );
}

void start();
