import { useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import { CHALLENGES } from "../learn/challenges";
import { ROBOT_LEVELS } from "../learn/robot";
import { QUIZ_TOTAL } from "../learn/quizzes";
import { useProgress, type Progress } from "../lib/progress";
import { useSession } from "../lib/auth";
import { safeGet, safeSet } from "../lib/storage";

interface Cert {
  id: string;
  emoji: string;
  /** [done, needed] */
  progress: (p: Progress) => [number, number];
}

const solved = (p: Progress, filter: (id: string) => boolean) => CHALLENGES.filter((c) => filter(c.id) && p.done[`challenge/${c.id}`]).length;
const pyCount = CHALLENGES.filter((c) => c.lang === "python").length;

export const CERTIFICATES: Cert[] = [
  { id: "python_starter", emoji: "🐍", progress: (p) => [solved(p, (id) => id.startsWith("py-")), 5] },
  { id: "python_champion", emoji: "🏆", progress: (p) => [solved(p, (id) => id.startsWith("py-")), pyCount] },
  { id: "c_cpp", emoji: "🔧", progress: (p) => [solved(p, (id) => id.startsWith("c-") || id.startsWith("cpp-")), 3] },
  { id: "robot", emoji: "🤖", progress: (p) => [ROBOT_LEVELS.filter((l) => p.done[`robot/${l.id}`]).length, ROBOT_LEVELS.length] },
  { id: "quiz", emoji: "🤔", progress: (p) => [Object.keys(p.done).filter((k) => k.startsWith("quiz/")).length, Math.min(20, QUIZ_TOTAL)] },
  { id: "explorer", emoji: "🧭", progress: (p) => [["explorer_python", "explorer_c", "explorer_cpp"].filter((b) => p.badges[b]).length, 3] },
  { id: "cbse_11", emoji: "📘", progress: (p) => [p.badges.cbse_11 ? 1 : 0, 1] },
  { id: "cbse_12", emoji: "🎓", progress: (p) => [p.badges.cbse_12 ? 1 : 0, 1] },
];

function CertificateView({ cert, name, onClose }: { cert: Cert; name: string; onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const date = new Date().toLocaleDateString(i18n.language === "en" ? "en-IN" : i18n.language, { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-black/55 p-4 print:static print:bg-white print:p-0" role="dialog" aria-label={t(`certs.items.${cert.id}`)}>
      <div className="mx-auto mb-3 flex max-w-3xl justify-end gap-2 print:hidden">
        <button className="btn btn-primary" onClick={() => window.print()} data-testid="cert-print">
          🖨️ {t("certs.print")}
        </button>
        <button className="btn" onClick={onClose}>
          ✕ {t("common.close")}
        </button>
      </div>
      <article
        className="print-area mx-auto flex aspect-[1.414] max-w-3xl flex-col items-center justify-center rounded-2xl p-6 text-center sm:p-10"
        style={{ background: "#ffffff", color: "#0d2b40", border: "14px double #024067", boxShadow: "inset 0 0 0 6px #01BCE1" }}
        data-testid="certificate"
      >
        <img src={`${import.meta.env.BASE_URL}brand/robokalam-logo.webp`} alt="Robokalam" className="mb-2 h-10 w-auto sm:h-14" />
        <div className="brand-title text-2xl sm:text-4xl" style={{ color: "#024067" }}>
          {t("certs.heading")}
        </div>
        <div className="mt-2 text-sm sm:text-base">{t("certs.presentedTo")}</div>
        <div className="mt-1 break-words text-3xl font-bold sm:text-5xl" style={{ color: "#F9A912", fontFamily: "var(--brand-font)" }} data-testid="cert-name">
          {name}
        </div>
        <div className="mt-3 text-sm sm:text-lg">{t("certs.forCompleting")}</div>
        <div className="mt-1 text-xl font-bold sm:text-3xl">
          {cert.emoji} {t(`certs.items.${cert.id}`)}
        </div>
        <div className="mt-1 max-w-xl text-sm sm:text-base">{t(`certs.about.${cert.id}`)}</div>
        <div className="mt-4 h-1.5 w-40 rounded-full" style={{ background: "linear-gradient(90deg,#024067,#01BCE1,#98BD3A,#F9A912)" }} />
        <div className="mt-3 text-sm">
          Kalam Compiler · {date}
        </div>
      </article>
    </div>
  );
}

export default function CertificatesScreen() {
  const { t } = useTranslation();
  const progress = useProgress();
  const session = useSession();
  const [name, setName] = useState(() => safeGet("kalam:certName") ?? (session?.role === "student" ? session.name : ""));
  const [open, setOpen] = useState<Cert | null>(null);
  return (
    <div className="flex min-h-full flex-col">
      <div className="print:hidden">
        <Header />
      </div>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 print:hidden">
        <h1 className="brand-title mb-1 text-3xl sm:text-4xl">📜 {t("certs.title")}</h1>
        <p className="muted mb-4">{t("certs.subtitle")}</p>
        <label className="mb-1 block font-bold" htmlFor="cert-name">
          ✍️ {t("certs.nameLabel")}
        </label>
        <input
          id="cert-name"
          className="field mb-6 max-w-md"
          maxLength={40}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            safeSet("kalam:certName", e.target.value);
          }}
          data-testid="cert-name-input"
        />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CERTIFICATES.map((c) => {
            const [done, need] = c.progress(progress);
            const earned = done >= need;
            return (
              <li key={c.id} className="card flex flex-col gap-2 p-4" style={{ opacity: earned ? 1 : 0.85, borderTop: `6px solid ${earned ? "var(--brand-green)" : "var(--border)"}` }} data-testid={`cert-${c.id}`}>
                <span className="text-4xl" aria-hidden="true">
                  {earned ? c.emoji : "🔒"}
                </span>
                <span className="text-lg font-bold">{t(`certs.items.${c.id}`)}</span>
                <span className="muted text-[15px]">{t(`certs.how.${c.id}`)}</span>
                <div className="h-2.5 overflow-hidden rounded-full" style={{ background: "var(--surface-2)" }} aria-hidden="true">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, (done / need) * 100)}%`, background: "var(--brand-green)" }} />
                </div>
                <span className="text-sm">
                  {Math.min(done, need)}/{need}
                </span>
                {earned && (
                  <button className="btn btn-primary mt-auto" disabled={!name.trim()} onClick={() => setOpen(c)} data-testid={`cert-open-${c.id}`}>
                    📜 {t("certs.view")}
                  </button>
                )}
                {earned && !name.trim() && <span className="muted text-sm">{t("certs.nameFirst")}</span>}
              </li>
            );
          })}
        </ul>
      </main>
      {open && <CertificateView cert={open} name={name.trim()} onClose={() => setOpen(null)} />}
    </div>
  );
}
