import { useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import { KalamFace } from "./Mascot";
import { useSession } from "../lib/auth";
import { navigate } from "../lib/router";
import { AVATARS, getProfile, setProfile } from "../lib/progress";
import { LANGUAGES } from "../languages";

type Goal = "blocks" | "python" | "javascript" | "java" | "c" | "cpp";

/** Where a learner can start, easiest first. The first two are marked for beginners. */
const STARTS: { id: Goal; emoji: string; bg: string; fg: string; beginner?: boolean }[] = [
  { id: "blocks", emoji: "🧱", bg: "#024067", fg: "#ffffff", beginner: true },
  { id: "python", emoji: LANGUAGES.python.emoji, bg: LANGUAGES.python.card.bg, fg: LANGUAGES.python.card.fg, beginner: true },
  { id: "javascript", emoji: LANGUAGES.javascript.emoji, bg: LANGUAGES.javascript.card.bg, fg: LANGUAGES.javascript.card.fg },
  { id: "java", emoji: LANGUAGES.java.emoji, bg: LANGUAGES.java.card.bg, fg: LANGUAGES.java.card.fg },
  { id: "c", emoji: LANGUAGES.c.emoji, bg: LANGUAGES.c.card.bg, fg: LANGUAGES.c.card.fg },
  { id: "cpp", emoji: LANGUAGES.cpp.emoji, bg: LANGUAGES.cpp.card.bg, fg: LANGUAGES.cpp.card.fg },
];

const startHref = (goal: string) => (goal === "blocks" ? "/blocks" : `/code/${goal}`);

/** Three friendly steps after signing up: pick a buddy, pick where to start, see how it works. */
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const [step, setStep] = useState(0);
  const [avatar, setAvatar] = useState<string>(() => getProfile().avatar ?? "");
  const [goal, setGoal] = useState<string>(() => getProfile().goal ?? "");
  const name = session?.name ?? "";

  const finish = (skip = false) => {
    setProfile({ ...(avatar ? { avatar } : {}), ...(goal ? { goal } : {}), welcomed: true });
    navigate(skip ? "/" : startHref(goal || "python"));
  };

  const dots = (
    <div className="flex justify-center gap-2" aria-label={t("welcome.stepOf", { step: step + 1, total: 3 })} role="img">
      {[0, 1, 2].map((i) => (
        <span key={i} className="h-2.5 rounded-full transition-all" style={{ width: i === step ? 28 : 10, background: i <= step ? "var(--brand-orange)" : "var(--surface-2)" }} />
      ))}
    </div>
  );

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8" data-testid="welcome">
        <div className="card relative overflow-hidden p-6 sm:p-8">
          <div className="brand-stripe absolute inset-x-0 top-0" aria-hidden="true" />
          <div className="mb-5 flex items-center justify-between gap-3">
            {dots}
            <button className="btn btn-sm" onClick={() => finish(true)} data-testid="welcome-skip">
              {t("welcome.skip")}
            </button>
          </div>

          {step === 0 && (
            <div className="text-center">
              <div className="mb-3 flex justify-center">
                {avatar ? (
                  <span className="text-7xl" aria-hidden="true">
                    {avatar}
                  </span>
                ) : (
                  <KalamFace size={88} mood="party" />
                )}
              </div>
              <h1 className="brand-title mb-2 text-3xl sm:text-4xl">{t("welcome.hi", { name })}</h1>
              <p className="muted mb-6 text-lg">{t("welcome.pickAvatar")}</p>
              <div className="mx-auto mb-6 grid max-w-md grid-cols-4 gap-3 sm:grid-cols-8" role="radiogroup" aria-label={t("welcome.pickAvatar")}>
                {AVATARS.map((a) => (
                  <button
                    key={a}
                    role="radio"
                    aria-checked={avatar === a}
                    className="aspect-square rounded-2xl text-3xl transition hover:scale-110"
                    style={{ background: avatar === a ? "var(--brand-orange)" : "var(--surface-2)", outline: avatar === a ? "3px solid var(--brand-navy)" : undefined }}
                    onClick={() => setAvatar(a)}
                    data-testid="avatar-option"
                  >
                    {a}
                  </button>
                ))}
              </div>
              <button className="btn btn-primary text-lg" onClick={() => setStep(1)} data-testid="welcome-next">
                {t("welcome.next")} →
              </button>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="brand-title mb-2 text-center text-3xl">{t("welcome.whereStart")}</h1>
              <p className="muted mb-6 text-center text-lg">{t("welcome.whereHelp")}</p>
              <ul className="mb-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={t("welcome.whereStart")}>
                {STARTS.map((s) => (
                  <li key={s.id}>
                    <button
                      role="radio"
                      aria-checked={goal === s.id}
                      className="relative flex w-full items-center gap-3 rounded-2xl p-4 text-start transition hover:-translate-y-0.5"
                      style={{ background: s.bg, color: s.fg, outline: goal === s.id ? "4px solid var(--brand-orange)" : undefined, outlineOffset: 2 }}
                      onClick={() => setGoal(s.id)}
                      data-testid={`goal-${s.id}`}
                    >
                      <span className="text-4xl" aria-hidden="true">
                        {s.emoji}
                      </span>
                      <span>
                        <span dir="ltr" className="block text-xl font-bold">
                          {s.id === "blocks" ? t("welcome.blocks") : LANGUAGES[s.id].name}
                        </span>
                        <span className="block text-[15px] leading-snug">{t(`welcome.goals.${s.id}`)}</span>
                      </span>
                      {s.beginner && (
                        <span className="absolute -top-2 end-3 rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "var(--brand-orange)", color: "#1b1b1b" }}>
                          🌱 {t("welcome.beginner")}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between gap-2">
                <button className="btn" onClick={() => setStep(0)}>
                  ← {t("welcome.back")}
                </button>
                <button className="btn btn-primary text-lg" disabled={!goal} onClick={() => setStep(2)} data-testid="welcome-next">
                  {t("welcome.next")} →
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="text-center">
              <h1 className="brand-title mb-6 text-3xl">{t("welcome.howTitle")}</h1>
              <ul className="mb-6 grid gap-3 text-start sm:grid-cols-3">
                {(["run", "oops", "keep"] as const).map((k, i) => (
                  <li key={k} className="rounded-2xl p-4" style={{ background: "var(--surface-2)" }}>
                    <span className="mb-1 block text-4xl" aria-hidden="true">
                      {["▶️", "🤔", "📁"][i]}
                    </span>
                    <span className="block text-lg font-bold">{t(`welcome.how.${k}.title`)}</span>
                    <span className="muted block leading-snug">{t(`welcome.how.${k}.text`)}</span>
                  </li>
                ))}
              </ul>
              <p className="mb-5 font-bold">🔒 {t("welcome.safe")}</p>
              <div className="flex justify-between gap-2">
                <button className="btn" onClick={() => setStep(1)}>
                  ← {t("welcome.back")}
                </button>
                <button className="btn btn-primary text-lg" onClick={() => finish()} data-testid="welcome-start">
                  🚀 {t("welcome.start")}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
