import { useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import EditorScreen from "./EditorScreen";
import { LANGUAGES, LANG_IDS } from "../languages";
import { CHALLENGES, SHOWN_TESTS, findChallenge, type Challenge } from "../learn/challenges";
import { localized } from "../examples";
import { runTests } from "../lib/grading";
import { outputMatches } from "../lib/outputCompare";
import { LangIcon } from "./Icon";
import { markDone, useProgress } from "../lib/progress";

/** List of self-checking challenges, grouped by language. */
export function ChallengesScreen() {
  const { t, i18n } = useTranslation();
  const progress = useProgress();
  const solved = CHALLENGES.filter((c) => progress.done[`challenge/${c.id}`]).length;
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <h1 className="brand-title mb-1 text-3xl sm:text-4xl">🏁 {t("challenges.title")}</h1>
        <p className="muted mb-2">{t("challenges.subtitle")}</p>
        <p className="mb-6 font-bold" data-testid="challenges-solved">
          ✅ {t("challenges.solvedCount", { n: solved, total: CHALLENGES.length })}
        </p>
        {LANG_IDS.map((lang) => {
          const list = CHALLENGES.filter((c) => c.lang === lang);
          if (!list.length) return null;
          const l = LANGUAGES[lang];
          return (
            <section key={lang} className="mb-8">
              <h2 className="mb-3 flex items-center gap-2 text-2xl font-bold">
                <LangIcon id={lang} size={34} /> <span dir="ltr">{l.name}</span>
              </h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((c) => {
                  const done = !!progress.done[`challenge/${c.id}`];
                  return (
                    <li key={c.id}>
                      <a
                        href={`#/challenge/${c.id}`}
                        className="card flex h-full flex-col gap-2 p-4 no-underline transition hover:-translate-y-0.5 hover:shadow-lg"
                        style={{ color: "var(--text)", borderTop: `6px solid ${l.card.bg}` }}
                        data-testid={`challenge-${c.id}`}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-3xl" aria-hidden="true">
                            {c.emoji}
                          </span>
                          <span className="text-sm font-bold">{done ? "✅ " + t("challenges.solved") : t(`examples.level${c.level}`)}</span>
                        </span>
                        <span className="text-lg font-bold leading-snug">{localized(c.title, i18n.language)}</span>
                        <span className="muted text-[15px] leading-snug">{localized(c.task, i18n.language)}</span>
                        {c.cbse && <span className="mt-auto text-sm font-bold" style={{ color: "var(--brand-navy-text, var(--text))" }}>📘 CBSE</span>}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </main>
    </div>
  );
}

type Result = { pass: boolean; input: string; expected: string; actual: string; problem?: string; shown: boolean };

function ChallengePanel({ c, code }: { c: Challenge; code: string }) {
  const { t, i18n } = useTranslation();
  const progress = useProgress();
  const [checking, setChecking] = useState<{ done: number; total: number } | null>(null);
  const [results, setResults] = useState<Result[] | null>(null);
  const [tries, setTries] = useState(0);
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState(false);
  const solved = !!progress.done[`challenge/${c.id}`];

  const check = async () => {
    setChecking({ done: 0, total: c.tests.length });
    setResults(null);
    try {
      const outs = await runTests(c.lang, code, c.tests, (done, total) => setChecking({ done, total }));
      const res = c.tests.map((tc, i) => {
        const o = outs[i] ?? { actual: "", problem: "error" as const };
        return { pass: !o.problem && outputMatches(o.actual, tc.expected, "exact"), input: tc.input, expected: tc.expected, actual: o.actual, problem: o.problem, shown: i < SHOWN_TESTS };
      });
      setResults(res);
      setTries((n) => n + 1);
      if (res.every((r) => r.pass)) markDone(`challenge/${c.id}`);
    } finally {
      setChecking(null);
    }
  };

  const allPass = results?.every((r) => r.pass);
  return (
    <section className="card shrink-0 overflow-auto p-3" style={{ borderInlineStart: "6px solid var(--brand-green)", maxHeight: "45vh" }} aria-label={t("challenges.task")} data-testid="challenge-panel">
      <div className="mb-1 flex items-start justify-between gap-2">
        <h2 className="text-lg font-bold">
          {c.emoji} {localized(c.title, i18n.language)}
        </h2>
        {solved && <span className="font-bold">✅ {t("challenges.solved")}</span>}
      </div>
      <p className="mb-2 leading-snug">{localized(c.task, i18n.language)}</p>
      <details className="mb-2">
        <summary className="cursor-pointer font-bold">🔎 {t("challenges.examples")}</summary>
        {c.tests.slice(0, SHOWN_TESTS).map((tc, i) => (
          <div key={i} className="mt-2 grid grid-cols-2 gap-2 text-[15px]" dir="ltr">
            <div>
              <div className="muted text-sm">{t("assignment.input")}</div>
              <pre className="whitespace-pre-wrap rounded-lg p-2" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>{tc.input}</pre>
            </div>
            <div>
              <div className="muted text-sm">{t("assignment.expected")}</div>
              <pre className="whitespace-pre-wrap rounded-lg p-2" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>{tc.expected}</pre>
            </div>
          </div>
        ))}
        <p className="muted mt-1 text-sm">{t("challenges.secretTests", { n: c.tests.length - SHOWN_TESTS })}</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-run" onClick={() => void check()} disabled={!!checking} data-testid="challenge-check">
          {checking ? `⏳ ${t("assignment.checkingN", { n: checking.done + 1, total: checking.total })}` : `✔️ ${t("challenges.check")}`}
        </button>
        <button className="btn" onClick={() => setHint((h) => !h)}>
          💡 {t("challenges.hint")}
        </button>
        {(tries >= 2 || solved) && (
          <button className="btn" onClick={() => setSolution((s) => !s)} data-testid="challenge-solution-button">
            👀 {t("challenges.showSolution")}
          </button>
        )}
      </div>
      {hint && (
        <pre dir="ltr" className="mt-2 whitespace-pre-wrap rounded-xl p-2 text-[15px]" style={{ background: "var(--tip-bg)", fontFamily: "var(--code-font)" }}>
          {localized(c.hint, i18n.language)}
        </pre>
      )}
      {solution && (
        <div className="mt-2">
          <p className="muted text-sm">{t("challenges.solutionNote")}</p>
          <pre dir="ltr" className="whitespace-pre-wrap rounded-xl p-2 text-[15px]" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
            {c.solution}
          </pre>
        </div>
      )}
      {results && (
        <div className="mt-3" aria-live="polite">
          <p className="mb-2 rounded-xl p-2 font-bold" style={{ background: allPass ? "var(--success-bg)" : "var(--error-bg)" }} data-testid="challenge-result">
            {allPass ? `🎉 ${t("challenges.allPassed")}` : t("challenges.someFailed", { n: results.filter((r) => r.pass).length, total: results.length })}
          </p>
          <ul className="space-y-1">
            {results.map((r, i) => (
              <li key={i} className="text-[15px]">
                {r.pass ? "✅" : "❌"} {r.shown ? t("challenges.testN", { n: i + 1 }) : t("challenges.secretN", { n: i + 1 })}
                {!r.pass && r.problem && <span className="muted"> — {t(`assignment.problem.${r.problem}`, { defaultValue: r.problem })}</span>}
                {!r.pass && r.shown && !r.problem && (
                  <div className="mt-1 grid grid-cols-2 gap-2" dir="ltr">
                    <pre className="whitespace-pre-wrap rounded-lg p-2" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
                      {t("challenges.expectedShort")}
                      {"\n"}
                      {r.expected}
                    </pre>
                    <pre className="whitespace-pre-wrap rounded-lg p-2" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
                      {t("challenges.yoursShort")}
                      {"\n"}
                      {r.actual}
                    </pre>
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

export function ChallengeScreen({ id }: { id: string }) {
  const { t } = useTranslation();
  const c = findChallenge(id);
  if (!c) {
    return (
      <div className="flex min-h-full flex-col">
        <Header />
        <p className="p-6">{t("challenges.notFound")}</p>
      </div>
    );
  }
  return (
    <EditorScreen
      key={c.id}
      lang={c.lang}
      storageKey={`kalam:challenge:${c.id}`}
      starterCode={c.starter}
      hideExamples
      headerExtra={
        <a className="btn" href="#/challenges">
          <span className="inline-block rtl:-scale-x-100">←</span> {t("challenges.all")}
        </a>
      }
      sidePanel={({ code }) => <ChallengePanel c={c} code={code} />}
    />
  );
}
