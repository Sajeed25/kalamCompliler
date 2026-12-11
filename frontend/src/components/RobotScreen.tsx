import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import CodeEditor from "./CodeEditor";
import ErrorCard from "./ErrorCard";
import { getRunner } from "../runners";
import type { ProgramError } from "../runners/types";
import { explainError, type Explanation } from "../explainer/explain";
import { ROBOT_LEVELS, MARK, PRELUDE_LINES, robotPrelude, startOf, goalOf, applyAction, codeLines, type RobotAction, type RobotState } from "../learn/robot";
import { localized } from "../examples";
import { getJSON, setJSON } from "../lib/storage";
import { markDone, useProgress } from "../lib/progress";
import { navigate } from "../lib/router";

const ARROW: Record<string, string> = { E: "→", S: "↓", W: "←", N: "↑" };
const STEP_MS = 320;

type Outcome = null | { kind: "win"; stars: number } | { kind: "notThere" } | { kind: "crash"; why: string } | { kind: "error"; exp: Explanation; raw: string };

/** Shift line numbers back by the hidden robot line put before the student's code. */
function fixLines(err: ProgramError): ProgramError {
  const shift = (n: number) => Math.max(1, n - PRELUDE_LINES);
  return {
    ...err,
    line: err.line ? shift(err.line) : err.line,
    raw: err.raw.replace(/line (\d+)/g, (_, n) => `line ${shift(Number(n))}`),
  };
}

export default function RobotScreen({ id }: { id: number }) {
  const { t, i18n } = useTranslation();
  const progress = useProgress();
  const level = ROBOT_LEVELS.find((l) => l.id === id) ?? ROBOT_LEVELS[0];
  const key = `kalam:robot:${level.id}`;
  const [code, setCode] = useState(() => getJSON<string | null>(key, null) ?? level.starter);
  const [robot, setRobot] = useState<RobotState>(() => startOf(level));
  const [trail, setTrail] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [printed, setPrinted] = useState("");
  const [outcome, setOutcome] = useState<Outcome>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [bump, setBump] = useState(false);
  const cancel = useRef(false);
  const goal = goalOf(level);

  useEffect(() => {
    const id = window.setTimeout(() => setJSON(key, code), 300);
    return () => window.clearTimeout(id);
  }, [code, key]);

  useEffect(() => {
    getRunner("python").preload();
    return () => {
      cancel.current = true;
      getRunner("python").stop();
    };
  }, []);

  const reset = () => {
    cancel.current = true;
    setRobot(startOf(level));
    setTrail([]);
    setOutcome(null);
    setPrinted("");
    setErrorLine(null);
    setBump(false);
  };

  const run = async () => {
    if (running) return;
    reset();
    cancel.current = false;
    setRunning(true);
    const runner = getRunner("python");
    const actions: RobotAction[] = [];
    let buf = "";
    let text = "";
    const result = await runner.run(robotPrelude(level) + code, (e) => {
      if (e.type === "stdout") {
        buf += e.text;
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith(MARK)) actions.push(line.slice(1) as RobotAction);
          else text += line + "\n";
        }
      } else if (e.type === "stderr") text += e.text;
      else if (e.type === "input-request") runner.sendInput("");
    });
    if (buf && !buf.startsWith(MARK)) text += buf;
    setPrinted(text);

    // Animate the robot's path.
    let s = startOf(level);
    const seen: string[] = [];
    for (const a of actions) {
      if (cancel.current) return;
      if (a === "crash") {
        setBump(true);
        break;
      }
      s = applyAction(s, a);
      if (a === "move") seen.push(`${s.r},${s.c}`);
      setRobot(s);
      setTrail([...seen]);
      await new Promise((r) => window.setTimeout(r, STEP_MS));
    }
    if (cancel.current) return;
    setRunning(false);

    if (result.ok) {
      if (s.r === goal.r && s.c === goal.c) {
        const stars = codeLines(code) <= level.best ? 3 : 2;
        markDone(`robot/${level.id}`, stars);
        setOutcome({ kind: "win", stars });
      } else setOutcome({ kind: "notThere" });
    } else if (result.stopped) {
      setOutcome(null);
    } else if (result.error?.type === "RobotCrash") {
      const why = /stuck/.test(result.error.message) ? "stuck" : /steps/.test(result.error.message) ? "tooMany" : "wall";
      setOutcome({ kind: "crash", why });
      const fixed = fixLines(result.error);
      if (fixed.line) setErrorLine(fixed.line);
    } else if (result.error) {
      const fixed = fixLines(result.error);
      const exp = explainError("python", fixed, code);
      setOutcome({ kind: "error", exp, raw: fixed.raw });
      if (exp.line) setErrorLine(exp.line);
    }
  };

  const next = ROBOT_LEVELS.find((l) => l.id === level.id + 1);

  return (
    <div className="flex min-h-full flex-col">
      <Header>
        <span className="rounded-xl px-3 py-1 text-lg font-bold" style={{ background: "var(--surface-2)" }}>
          🤖 {t("robot.title")}
        </span>
      </Header>
      <main className="mx-auto grid w-full max-w-6xl flex-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-3">
          <nav className="flex flex-wrap gap-2" aria-label={t("robot.levels")}>
            {ROBOT_LEVELS.map((l) => {
              const stars = progress.done[`robot/${l.id}`] ?? 0;
              return (
                <a
                  key={l.id}
                  href={`#/robot/${l.id}`}
                  className={`btn ${l.id === level.id ? "btn-primary" : ""}`}
                  aria-current={l.id === level.id ? "page" : undefined}
                  data-testid={`robot-level-${l.id}`}
                  title={localized(l.title, i18n.language)}
                >
                  {l.id}
                  {stars > 0 && <span aria-label={t("examples.stars", { count: stars })}>{"⭐".repeat(stars)}</span>}
                </a>
              );
            })}
          </nav>
          <section className="card p-3" style={{ borderInlineStart: "6px solid var(--brand-orange)" }}>
            <h1 className="text-xl font-bold">
              {t("robot.levelN", { n: level.id })}: {localized(level.title, i18n.language)}
            </h1>
            <p className="mt-1 leading-snug">{localized(level.goal, i18n.language)}</p>
            <p className="mt-2 flex flex-wrap gap-1.5 text-[15px]" dir="ltr">
              {level.commands.map((c) => (
                <code key={c} className="rounded-lg px-2 py-0.5" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
                  {c}
                </code>
              ))}
            </p>
            <p className="muted mt-2 text-sm">⭐⭐⭐ {t("robot.starsRule", { n: level.best })}</p>
          </section>
          <div className="flex flex-wrap gap-2">
            {running ? (
              <button className="btn btn-stop text-lg" onClick={() => { cancel.current = true; getRunner("python").stop(); setRunning(false); }}>
                ⏹ {t("toolbar.stop")}
              </button>
            ) : (
              <button className="btn btn-run text-lg" onClick={() => void run()} data-testid="robot-run">
                ▶ {t("toolbar.run")}
              </button>
            )}
            <button className="btn" onClick={reset} disabled={running}>
              ↺ {t("robot.resetRobot")}
            </button>
            <button className="btn" onClick={() => { setCode(level.starter); reset(); }} disabled={running}>
              🧹 {t("toolbar.resetStarter")}
            </button>
          </div>
          <div className="min-h-[260px] flex-1 overflow-hidden rounded-2xl" style={{ border: "1px solid var(--border)" }}>
            <CodeEditor value={code} lang="python" onChange={setCode} onRun={() => void run()} errorLine={errorLine} ariaLabel={t("editor.aria", { lang: "Python" })} />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div
            className="mx-auto grid w-full max-w-[560px] gap-0.5 rounded-2xl p-2"
            style={{ gridTemplateColumns: `repeat(${level.grid[0].length}, minmax(0, 1fr))`, background: "var(--brand-navy)" }}
            role="img"
            aria-label={t("robot.mazeLabel", { r: robot.r, c: robot.c })}
            data-testid="robot-maze"
            dir="ltr"
          >
            {level.grid.flatMap((row, r) =>
              [...row].map((cell, c) => {
                const here = robot.r === r && robot.c === c;
                const wall = cell === "#";
                return (
                  <div
                    key={`${r}-${c}`}
                    className="flex aspect-square items-center justify-center rounded-md text-[clamp(14px,3.5vw,30px)]"
                    style={{ background: wall ? "#0b2a3f" : trail.includes(`${r},${c}`) ? "#c9eef8" : "#f4fbfe" }}
                  >
                    {here ? (
                      <span className={`relative transition-transform ${bump ? "animate-bounce" : ""}`} data-testid="robot">
                        🤖<span className="absolute -bottom-1 -end-1 text-[0.5em] font-bold" style={{ color: "var(--brand-navy)" }}>{ARROW[robot.dir]}</span>
                      </span>
                    ) : cell === "G" ? (
                      "🚩"
                    ) : wall ? (
                      ""
                    ) : null}
                  </div>
                );
              }),
            )}
          </div>

          {outcome?.kind === "win" && (
            <div className="rounded-2xl p-4 text-center" style={{ background: "var(--success-bg)" }} role="status" data-testid="robot-win">
              <div className="text-3xl">{"⭐".repeat(outcome.stars)}</div>
              <p className="text-lg font-bold">🎉 {t("robot.win")}</p>
              {outcome.stars < 3 && <p className="muted">{t("robot.shorter", { n: level.best })}</p>}
              {next ? (
                <button className="btn btn-primary mt-2" onClick={() => navigate(`/robot/${next.id}`)}>
                  {t("robot.nextLevel")} <span className="inline-block rtl:-scale-x-100">▶</span>
                </button>
              ) : (
                <p className="mt-2 font-bold">🏆 {t("robot.allDone")}</p>
              )}
            </div>
          )}
          {outcome?.kind === "notThere" && (
            <p className="rounded-2xl p-3 font-bold" style={{ background: "var(--tip-bg)" }} role="status">
              🚩 {t("robot.notThere")}
            </p>
          )}
          {outcome?.kind === "crash" && (
            <p className="rounded-2xl p-3 font-bold" style={{ background: "var(--error-bg)" }} role="alert" data-testid="robot-crash">
              💥 {t(`robot.crash.${outcome.why}`)} {errorLine ? <span className="muted">({t("error.line", { line: errorLine })})</span> : null}
            </p>
          )}
          {outcome?.kind === "error" && <ErrorCard exp={outcome.exp} raw={outcome.raw} onShowLine={(l) => setErrorLine(l)} />}
          {printed.trim() && (
            <div>
              <div className="mb-1 font-bold">📺 {t("layout.output")}</div>
              <pre dir="ltr" className="max-h-40 overflow-auto whitespace-pre-wrap rounded-xl p-2" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
                {printed}
              </pre>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
