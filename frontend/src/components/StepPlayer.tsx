import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TraceStep } from "../runners/types";

interface Props {
  steps: TraceStep[];
  output: string;
  truncated?: boolean;
  /** Tell the editor which line to highlight (null = none). */
  onLine: (line: number | null) => void;
  onClose: () => void;
}

/** "Watch it run": go through a Python program one line at a time and see its variables change. */
export default function StepPlayer({ steps, output, truncated, onLine, onClose }: Props) {
  const { t } = useTranslation();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const step = steps[Math.min(i, steps.length - 1)];
  const prev = i > 0 ? steps[i - 1] : null;
  const last = steps.length - 1;

  useEffect(() => {
    onLine(step && step.l > 0 ? step.l : null);
  }, [step, onLine]);
  useEffect(() => () => onLine(null), [onLine]);

  useEffect(() => {
    if (!playing) return;
    if (i >= last) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setI((x) => Math.min(last, x + 1)), 700);
    return () => window.clearTimeout(id);
  }, [playing, i, last]);

  if (!step) return null;
  const vars = Object.entries(step.v);
  const shown = output.slice(0, step.o);

  return (
    <section className="card mb-3 p-3" style={{ borderInlineStart: "6px solid var(--brand-sky)" }} aria-label={t("step.title")} data-testid="step-player">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold">👣 {t("step.title")}</h3>
        <button className="btn" onClick={onClose}>
          ✕ {t("common.close")}
        </button>
      </div>
      <p className="mb-2 font-bold" aria-live="polite" data-testid="step-status">
        {step.l > 0 ? t("step.atLine", { n: i + 1, total: steps.length, line: step.l }) : t("step.finished", { total: steps.length - 1 })}
        {step.f && <span className="muted"> · {t("step.inFunction", { name: step.f })}</span>}
      </p>
      <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label={t("step.controls")}>
        <button className="btn" onClick={() => setI(0)} disabled={i === 0} aria-label={t("step.first")}>
          <span className="inline-block rtl:-scale-x-100">⏮</span>
        </button>
        <button className="btn" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0} data-testid="step-back">
          <span className="inline-block rtl:-scale-x-100">◀</span> {t("step.back")}
        </button>
        <button className="btn btn-primary" onClick={() => setI((x) => Math.min(last, x + 1))} disabled={i >= last} data-testid="step-next">
          {t("step.next")} <span className="inline-block rtl:-scale-x-100">▶</span>
        </button>
        <button className="btn" onClick={() => setPlaying((p) => !p)} disabled={i >= last && !playing}>
          {playing ? "⏸ " + t("step.pause") : "⏯ " + t("step.play")}
        </button>
        <button className="btn" onClick={() => setI(last)} disabled={i >= last} aria-label={t("step.last")}>
          <span className="inline-block rtl:-scale-x-100">⏭</span>
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={last}
        value={i}
        onChange={(e) => setI(Number(e.target.value))}
        className="mb-3 w-full"
        aria-label={t("step.slider")}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 font-bold">📦 {t("step.variables")}</div>
          {vars.length === 0 ? (
            <p className="muted">{t("step.noVariables")}</p>
          ) : (
            <table className="w-full text-[15px]" dir="ltr" data-testid="step-vars">
              <tbody>
                {vars.map(([k, v]) => {
                  const changed = !prev || prev.f !== step.f || prev.v[k] !== v;
                  return (
                    <tr key={k} style={changed && i > 0 ? { background: "var(--tip-bg)" } : undefined}>
                      <td className="py-0.5 pe-3 font-bold" style={{ fontFamily: "var(--code-font)" }}>
                        {k}
                      </td>
                      <td className="break-all py-0.5" style={{ fontFamily: "var(--code-font)" }}>
                        {v}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <div>
          <div className="mb-1 font-bold">📺 {t("step.outputSoFar")}</div>
          <pre dir="ltr" className="max-h-40 overflow-auto whitespace-pre-wrap rounded-xl p-2 text-[15px]" style={{ background: "var(--surface-2)", fontFamily: "var(--code-font)" }}>
            {shown || " "}
          </pre>
        </div>
      </div>
      {truncated && <p className="muted mt-2 text-sm">{t("step.truncated")}</p>}
    </section>
  );
}
