import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import EditorScreen from "./EditorScreen";
import { api, ApiError } from "../lib/api";
import { useServerConfig } from "../lib/serverConfig";
import { runTests } from "../lib/grading";
import { useSession } from "../lib/auth";
import { LANGUAGES, type LangId } from "../languages";
import { awardBadge } from "../lib/progress";

export interface TestCase {
  input: string;
  expected: string;
  hidden: boolean;
  /** Secret exact-match tests: a fingerprint of the expected output instead of the text. */
  expected_sha256?: string;
}

export interface Assignment {
  id: number;
  class_id: number;
  title: string;
  instructions: string;
  language: LangId;
  starter_code: string;
  tests: TestCase[];
  match_mode: "exact" | "contains";
  created_at: string;
  /** Timed exam (Node.js classroom server). */
  exam_minutes?: number | null;
  block_paste?: boolean;
  exam?: { minutes: number; block_paste: boolean; started_at: string | null; ends_at: string | null } | null;
}

interface MyAssignment extends Assignment {
  my_status: "new" | "tried" | "passed";
  my_best: { passed: number; total: number } | null;
}

export interface TestResult {
  index: number;
  passed: boolean;
  hidden: boolean;
  input?: string;
  expected?: string;
  actual?: string;
  problem?: "timeout" | "error" | "output-limit" | "compile";
  error?: string;
}

export function StudentHome() {
  const { t } = useTranslation();
  const session = useSession();
  const [items, setItems] = useState<MyAssignment[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (session?.role !== "student") return;
    api<MyAssignment[]>("/api/student/assignments")
      .then(setItems)
      .catch(() => setError(true));
  }, [session]);

  if (session?.role !== "student") return <NeedLogin />;

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        <h1 className="mb-1 brand-title text-3xl">🎒 {t("student.hello", { name: session.name })}</h1>
        <p className="muted mb-6">{session.className}</p>
        <h2 className="mb-3 text-xl font-bold">📚 {t("student.assignments")}</h2>
        {error && <p role="alert">{t("login.serverProblem")}</p>}
        {!items && !error && <p>⏳ {t("common.loading")}</p>}
        {items?.length === 0 && <p className="card p-5">{t("student.noAssignments")} 🎉</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {items?.map((a) => (
            <li key={a.id}>
              <a href={`#/assignment/${a.id}`} className="card flex h-full flex-col gap-1 p-4 no-underline" style={{ color: "var(--text)" }}>
                <span className="flex items-center justify-between gap-2 text-lg font-bold">
                  <span>
                    {LANGUAGES[a.language].emoji} {a.title}
                  </span>
                  <span>{a.my_status === "passed" ? "✅" : a.my_status === "tried" ? "🟡" : "🆕"}</span>
                </span>
                <span className="muted">
                  {t(`student.status.${a.my_status}`)}
                  {a.my_best ? ` · ${a.my_best.passed}/${a.my_best.total}` : ""}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <a className="btn" href="#/">
            🏠 {t("student.freeCoding")}
          </a>
          <a className="btn" href="#/badges">
            🏅 {t("nav.badges")}
          </a>
        </div>
      </main>
    </div>
  );
}

export function NeedLogin() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto max-w-xl flex-1 px-4 py-10 text-center">
        <p className="mb-4 text-xl">{t("student.needLogin")}</p>
        <a className="btn btn-primary" href="#/login">
          🔑 {t("nav.login")}
        </a>
      </main>
    </div>
  );
}

export function AssignmentScreen({ id }: { id: number }) {
  const { t } = useTranslation();
  const session = useSession();
  const [a, setA] = useState<Assignment | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api<Assignment>(`/api/assignments/${id}`)
      .then(setA)
      .catch(() => setError(true));
  }, [id]);

  if (!session) return <NeedLogin />;
  if (error)
    return (
      <div className="flex min-h-full flex-col">
        <Header />
        <p className="p-8 text-center" role="alert">{t("student.assignmentMissing")}</p>
      </div>
    );
  if (!a)
    return (
      <div className="flex min-h-full flex-col">
        <Header />
        <p className="p-8 text-center">⏳ {t("common.loading")}</p>
      </div>
    );

  const owner = session.role === "student" ? session.studentId : session.role === "teacher" ? `t${session.teacherId}` : `l${session.learnerId}`;
  if (session.role === "student" && a.exam && !a.exam.started_at) return <ExamStart assignment={a} onStarted={setA} />;
  const blockPaste = session.role === "student" && !!a.block_paste;
  return (
    <EditorScreen
      key={a.exam?.started_at ?? "open"}
      blockPaste={blockPaste}
      lang={a.language}
      storageKey={`kalam:assignment:${a.id}:${owner}`}
      starterCode={a.starter_code}
      hideExamples
      headerExtra={<span className="truncate font-bold">📝 {a.title}</span>}
      sidePanel={({ code }) => <AssignmentPanel assignment={a} code={code} canSubmit={session.role === "student"} />}
    />
  );
}

function ExamStart({ assignment: a, onStarted }: { assignment: Assignment; onStarted: (a: Assignment) => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <section className="card p-6 text-center" data-testid="exam-start">
          <div className="text-5xl" aria-hidden="true">
            ⏱️
          </div>
          <h1 className="brand-title mt-2 text-2xl">{a.title}</h1>
          <p className="mt-3 text-lg">{t("exam.intro", { minutes: a.exam!.minutes })}</p>
          {a.exam!.block_paste && <p className="muted mt-2">{t("exam.noPaste")}</p>}
          {error && <p className="mt-3 font-bold" style={{ color: "var(--danger)" }} role="alert">{t("login.serverProblem")}</p>}
          <button
            className="btn btn-primary mt-5 text-lg"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                onStarted(await api<Assignment>(`/api/assignments/${a.id}/start`, { method: "POST" }));
              } catch {
                setError(true);
                setBusy(false);
              }
            }}
            data-testid="exam-start-button"
          >
            ▶ {t("exam.start")}
          </button>
        </section>
      </main>
    </div>
  );
}

/** Minutes and seconds left, updated every second. */
function useCountdown(endsAt: string | null | undefined): number | null {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setLeft(Math.max(0, Math.round((Date.parse(endsAt) - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [endsAt]);
  return left;
}

function AssignmentPanel({ assignment: a, code, canSubmit }: { assignment: Assignment; code: string; canSubmit: boolean }) {
  const { t } = useTranslation();
  const server = useServerConfig();
  const [results, setResults] = useState<TestResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(true);
  const left = useCountdown(a.exam?.ends_at);
  const timeUp = left !== null && left <= 0;

  const check = async () => {
    setBusy(true);
    setError(null);
    try {
      let res: { results: TestResult[]; passed: number; total: number };
      if (server?.grading === "browser") {
        // This server can't run programs: run each test here, the server compares the outputs.
        const outputs = await runTests(a.language, code, a.tests, (done, total) => setProgress([done, total]));
        res = await api(`/api/assignments/${a.id}/submit`, { body: { code, outputs } });
      } else {
        res = await api(`/api/assignments/${a.id}/check`, { body: { code } });
      }
      setResults(res.results);
      if (res.total > 0 && res.passed === res.total) awardBadge("assignment_star");
    } catch (e) {
      const err = e as ApiError;
      setError(err.message === "offline" ? t("errors.offline") : err.code === "exam_over" ? t("exam.over") : err.status === 429 ? t("errors.rate_limited") : t("assignment.checkFailed"));
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const passed = results?.filter((r) => r.passed).length ?? 0;
  const visibleTests = a.tests.filter((x) => !x.hidden);

  return (
    <section className="card max-h-[45vh] shrink-0 overflow-auto p-4" aria-label={t("assignment.panel")}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">📝 {a.title}</h2>
        <button className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "▲" : "▼"} <span className="sr-only">{t("assignment.toggle")}</span>
        </button>
      </div>
      {open && (
        <>
          <p className="mt-2 whitespace-pre-wrap leading-relaxed">{a.instructions}</p>
          {visibleTests.length > 0 && (
            <details className="mt-3">
              <summary className="cursor-pointer font-bold">🔎 {t("assignment.exampleTests")}</summary>
              <ul className="mt-2 space-y-2">
                {visibleTests.map((tc, i) => (
                  <li key={i} className="rounded-xl p-2 text-sm" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
                    {tc.input && (
                      <div>
                        <strong>{t("assignment.input")}:</strong> <span className="whitespace-pre-wrap">{tc.input}</span>
                      </div>
                    )}
                    <div>
                      <strong>{t("assignment.expected")}:</strong> <span className="whitespace-pre-wrap">{tc.expected}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
      {left !== null && (
        <p className="mt-3 rounded-xl p-2 text-center text-lg font-bold" style={{ background: timeUp ? "var(--error-bg)" : "var(--tip-bg)" }} role="timer" aria-live="off" data-testid="exam-timer">
          ⏱️ {timeUp ? t("exam.over") : t("exam.left", { time: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` })}
        </p>
      )}
      {canSubmit ? (
        <button className="btn btn-primary mt-3 w-full text-lg" onClick={() => void check()} disabled={busy || timeUp} data-testid="check-button">
          {busy ? "⏳ " + (progress ? t("assignment.checkingN", { n: Math.min(progress[0] + 1, progress[1]), total: progress[1] }) : t("assignment.checking")) : "✅ " + t("assignment.check")}
        </button>
      ) : (
        <p className="muted mt-3">{t("assignment.teacherPreview")}</p>
      )}
      {error && <p className="mt-2 font-bold" style={{ color: "var(--danger)" }} role="alert">{error}</p>}
      {results && (
        <div className="mt-3" role="status" aria-live="polite">
          <p className="mb-2 text-lg font-bold">
            {passed === results.length ? `🎉 ${t("assignment.allPassed")}` : t("assignment.someFailed", { passed, total: results.length })}
          </p>
          <ul className="space-y-2">
            {results.map((r) => (
              <li key={r.index} className="rounded-xl p-2" style={{ background: r.passed ? "var(--success-bg)" : "var(--error-bg)" }}>
                <strong>
                  {r.passed ? "✅" : "❌"} {t("assignment.test", { n: r.index + 1 })}
                  {r.hidden ? ` (${t("assignment.secret")})` : ""}
                </strong>
                {!r.passed && (
                  <div className="mt-1 text-[15px]">
                    {r.problem ? t(`assignment.problem.${r.problem}`) : t("assignment.differentOutput")}
                    {!r.hidden && r.actual != null && (
                      <pre dir="ltr" className="mt-1 whitespace-pre-wrap rounded-lg p-2 text-sm" style={{ background: "var(--surface)", fontFamily: "var(--code-font)" }}>
                        {t("assignment.yours")}: {r.actual || t("assignment.nothing")}
                        {"\n"}
                        {t("assignment.expected")}: {r.expected}
                      </pre>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
