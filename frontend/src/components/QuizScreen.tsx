import { useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import { QUIZ_CHAPTERS, QUIZ_TOTAL, findChapter, type QuizChapter } from "../learn/quizzes";
import { localized } from "../examples";
import { markDone, useProgress } from "../lib/progress";
import { packCode } from "../lib/shareLink";
import { navigate } from "../lib/router";

/** "What will this print?" — pick a chapter. */
export function QuizHome() {
  const { t, i18n } = useTranslation();
  const progress = useProgress();
  const right = Object.keys(progress.done).filter((k) => k.startsWith("quiz/")).length;
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <h1 className="brand-title mb-1 text-3xl sm:text-4xl">🤔 {t("quiz.title")}</h1>
        <p className="muted mb-2">{t("quiz.subtitle")}</p>
        <p className="mb-6 font-bold">✅ {t("quiz.rightCount", { n: right, total: QUIZ_TOTAL })}</p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUIZ_CHAPTERS.map((c) => {
            const got = c.questions.filter((q) => progress.done[`quiz/${q.id}`]).length;
            return (
              <li key={c.id}>
                <a href={`#/quiz/${c.id}`} className="card flex h-full flex-col gap-2 p-4 no-underline transition hover:-translate-y-0.5 hover:shadow-lg" style={{ color: "var(--text)", borderTop: "6px solid var(--brand-orange)" }} data-testid={`quiz-${c.id}`}>
                  <span className="text-3xl" aria-hidden="true">
                    {c.emoji}
                  </span>
                  <span className="text-lg font-bold">{localized(c.title, i18n.language)}</span>
                  <span className="muted text-sm">📘 CBSE {t(`cbse.class${c.cls}`)}</span>
                  <span className="mt-auto text-sm font-bold">
                    {got}/{c.questions.length} ✅
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}

function Quiz({ chapter }: { chapter: QuizChapter }) {
  const { t, i18n } = useTranslation();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const q = chapter.questions[i];

  if (finished) {
    const total = chapter.questions.length;
    return (
      <div className="card p-6 text-center" data-testid="quiz-finished">
        <div className="text-6xl" aria-hidden="true">
          {score === total ? "🏆" : score >= total / 2 ? "🎉" : "💪"}
        </div>
        <h2 className="mt-2 text-2xl font-bold">{t("quiz.score", { n: score, total })}</h2>
        <p className="muted mt-1">{score === total ? t("quiz.perfect") : t("quiz.tryAgainText")}</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button
            className="btn btn-primary"
            onClick={() => {
              setI(0);
              setPicked(null);
              setScore(0);
              setFinished(false);
            }}
          >
            🔁 {t("quiz.again")}
          </button>
          <a className="btn" href="#/quiz">
            📚 {t("quiz.chapters")}
          </a>
        </div>
      </div>
    );
  }

  const answered = picked !== null;
  return (
    <div className="card p-4 sm:p-6" data-testid="quiz-question">
      <p className="muted mb-2 font-bold">{t("quiz.questionN", { n: i + 1, total: chapter.questions.length })}</p>
      <h2 className="mb-3 text-xl font-bold">{t("quiz.prompt")}</h2>
      <pre dir="ltr" className="mb-4 overflow-auto whitespace-pre rounded-xl p-3 text-[17px]" style={{ background: "var(--editor-bg)", color: "var(--editor-fg)", fontFamily: "var(--code-font)", border: "2px solid var(--border)" }}>
        {q.code}
      </pre>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={t("quiz.options")}>
        {q.options.map((o, k) => {
          const isRight = k === q.answer;
          const bg = !answered ? undefined : isRight ? "var(--success-bg)" : k === picked ? "var(--error-bg)" : undefined;
          return (
            <button
              key={k}
              className="btn justify-start text-start"
              style={{ background: bg, minHeight: 56 }}
              disabled={answered}
              data-testid={`quiz-option-${k}`}
              onClick={() => {
                setPicked(k);
                if (isRight) {
                  setScore((s) => s + 1);
                  markDone(`quiz/${q.id}`);
                }
              }}
            >
              <span aria-hidden="true">{answered ? (isRight ? "✅" : k === picked ? "❌" : "▫️") : String.fromCharCode(65 + k)}</span>
              <pre dir="ltr" className="whitespace-pre-wrap" style={{ fontFamily: "var(--code-font)" }}>
                {o}
              </pre>
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-4" aria-live="polite">
          <p className="mb-1 text-lg font-bold" data-testid="quiz-feedback">
            {picked === q.answer ? "🎉 " + t("quiz.right") : "🤔 " + t("quiz.wrong")}
          </p>
          <p className="leading-relaxed">{localized(q.explain, i18n.language)}</p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button className="btn" onClick={() => void packCode(q.code).then((p) => navigate(`/code/python?code=${p}`))}>
              ▶ {t("quiz.tryIt")}
            </button>
            <button
              className="btn btn-primary"
              data-testid="quiz-next"
              onClick={() => {
                if (i + 1 >= chapter.questions.length) setFinished(true);
                else {
                  setI(i + 1);
                  setPicked(null);
                }
              }}
            >
              {t("step.next")} <span className="inline-block rtl:-scale-x-100">▶</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function QuizScreen({ id }: { id: string }) {
  const { t, i18n } = useTranslation();
  const chapter = findChapter(id);
  return (
    <div className="flex min-h-full flex-col">
      <Header>
        <a className="btn" href="#/quiz">
          <span className="inline-block rtl:-scale-x-100">←</span> {t("quiz.chapters")}
        </a>
      </Header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        {chapter ? (
          <>
            <h1 className="brand-title mb-4 text-3xl">
              {chapter.emoji} {localized(chapter.title, i18n.language)}
            </h1>
            <Quiz key={chapter.id} chapter={chapter} />
          </>
        ) : (
          <p>{t("challenges.notFound")}</p>
        )}
      </main>
    </div>
  );
}
