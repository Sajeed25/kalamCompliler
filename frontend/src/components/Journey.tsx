import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { PROGRAMS_PULLED } from "../lib/programSync";
import { useProgress, type Progress } from "../lib/progress";
import { listProjects } from "../lib/projects";
import Icon, { type IconName } from "./Icon";
import { LANG_IDS, type LangId } from "../languages";

export interface JourneyStep {
  id: string;
  icon: IconName;
  href: string;
  done: boolean;
}

/** A learner's first steps, worked out from their own progress (nothing extra is stored). */
export function journeySteps(p: Progress, hasPrograms: boolean): JourneyStep[] {
  const goal = p.profile?.goal;
  const lang: LangId = goal && goal !== "blocks" && (LANG_IDS as readonly string[]).includes(goal) ? (goal as LangId) : "python";
  const doneWith = (prefix: string) => Object.keys(p.done).some((k) => k.startsWith(prefix));
  return [
    { id: "run", icon: "play", href: `#/code/${lang}`, done: !!p.badges.first_run },
    { id: "change", icon: "pencil", href: `#/code/${lang}`, done: !!p.badges.creator },
    { id: "keep", icon: "folder", href: `#/code/${lang}`, done: hasPrograms },
    { id: "fix", icon: "bug", href: `#/code/${lang}`, done: !!p.badges.bug_fixer },
    { id: "robot", icon: "robot", href: "#/robot/1", done: doneWith("robot/") },
    { id: "challenge", icon: "flag", href: "#/challenges", done: doneWith("challenge/") },
  ];
}

const anyPrograms = () => LANG_IDS.some((l) => listProjects(l).length > 0);

/** "Your first steps" checklist with a progress bar. */
export default function Journey({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const progress = useProgress();
  // Programs can arrive from the account after this renders (first sync on a new computer).
  const [, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(PROGRAMS_PULLED, bump);
    return () => window.removeEventListener(PROGRAMS_PULLED, bump);
  }, []);
  const steps = journeySteps(progress, anyPrograms());
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const all = done === steps.length;

  return (
    <section className="card p-5" aria-labelledby="journey-title" data-testid="journey">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="journey-title" className="flex items-center gap-2 text-xl font-bold">
          <Icon name="compass" size={30} /> {t("journey.title")}
        </h2>
        <span className="font-bold" data-testid="journey-count">
          {t("journey.count", { done, total: steps.length })}
        </span>
      </div>
      <div
        className="mb-4 h-3 overflow-hidden rounded-full"
        style={{ background: "var(--surface-2)" }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
        aria-label={t("journey.title")}
      >
        <div className="h-full rounded-full transition-all" style={{ width: `${(done / steps.length) * 100}%`, background: "linear-gradient(90deg, var(--brand-green), var(--brand-sky))" }} />
      </div>
      {all ? (
        <p className="flex items-center gap-2 text-lg font-bold"><Icon name="medal" size={32} /> {t("journey.allDone")}</p>
      ) : compact && next ? (
        <a href={next.href} className="btn btn-primary w-full justify-center text-lg" data-testid="journey-next">
          <Icon name={next.icon} size={28} /> {t("journey.next")}: {t(`journey.steps.${next.id}`)}
        </a>
      ) : (
        <ol className="grid gap-2 sm:grid-cols-2">
          {steps.map((s) => (
            <li key={s.id}>
              <a
                href={s.href}
                className="flex items-center gap-3 rounded-xl p-2.5 no-underline transition hover:-translate-y-0.5"
                style={{ background: s.done ? "var(--success-bg)" : "var(--surface-2)", color: "var(--text)", outline: s === next ? "2px solid var(--brand-orange)" : undefined }}
                data-testid={`journey-${s.id}`}
                data-done={s.done}
              >
                <Icon name={s.done ? "check" : s.icon} size={32} />
                <span className={s.done ? "line-through opacity-70" : "font-bold"}>{t(`journey.steps.${s.id}`)}</span>
                <span className="sr-only">{s.done ? t("journey.doneLabel") : ""}</span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
