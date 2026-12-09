import { useState } from "react";
import { useTranslation } from "react-i18next";
import Modal from "./Modal";
import { KalamFace } from "./Mascot";
import { finishTour } from "../lib/tour";

const STEPS = [
  { id: "welcome", emoji: "👋" },
  { id: "languages", emoji: "🐍" },
  { id: "run", emoji: "▶️" },
  { id: "errors", emoji: "🩹" },
  { id: "learn", emoji: "🎯" },
  { id: "settings", emoji: "⚙️" },
] as const;

/** A short welcome tour for first-time visitors. */
export default function Tour() {
  const { t } = useTranslation();
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  return (
    <Modal title={`🧭 ${t("tour.title")}`} onClose={finishTour}>
      <div className="flex items-start gap-4" data-testid="tour">
        <KalamFace mood={i === 0 ? "party" : "happy"} size={64} />
        <div className="min-w-0 flex-1">
          <h3 className="mb-2 text-xl font-bold">
            <span aria-hidden="true">{step.emoji}</span> {t(`tour.steps.${step.id}.title`)}
          </h3>
          <p className="text-[17px] leading-relaxed">{t(`tour.steps.${step.id}.text`)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5" aria-hidden="true">
        {STEPS.map((s, k) => (
          <span key={s.id} className="h-2.5 rounded-full transition-all" style={{ width: k === i ? 24 : 10, background: k === i ? "var(--brand-sky)" : "var(--border)" }} />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {t("tour.stepOf", { n: i + 1, total: STEPS.length })}
      </p>
      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <button className="btn" onClick={finishTour} data-testid="tour-skip">
          {t("tour.skip")}
        </button>
        <div className="flex gap-2">
          {i > 0 && (
            <button className="btn" onClick={() => setI(i - 1)}>
              <span className="inline-block rtl:-scale-x-100">◀</span> {t("step.back")}
            </button>
          )}
          <button className="btn btn-primary" onClick={() => (last ? finishTour() : setI(i + 1))} data-testid="tour-next">
            {last ? "🚀 " + t("tour.start") : t("step.next")} {!last && <span className="inline-block rtl:-scale-x-100">▶</span>}
          </button>
        </div>
      </div>
    </Modal>
  );
}
