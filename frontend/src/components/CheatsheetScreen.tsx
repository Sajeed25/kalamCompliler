import { useTranslation } from "react-i18next";
import Header from "./Header";
import { LANGUAGES, LANG_IDS, type LangId } from "../languages";
import { CHEATSHEETS, SECTIONS, runnable } from "../learn/cheatsheets";
import { packCode } from "../lib/shareLink";
import { LangIcon } from "./Icon";
import { navigate } from "../lib/router";

/** #/cheatsheet/<lang>: the most useful code for one language on one printable page. */
export default function CheatsheetScreen({ lang }: { lang: LangId }) {
  const { t } = useTranslation();
  const info = LANGUAGES[lang];
  const sheet = CHEATSHEETS[lang];
  const tryIt = async (code: string) => navigate(`/code/${lang}?code=${await packCode(code)}`);

  return (
    <div className="flex min-h-full flex-col">
      <div className="no-print">
        <Header />
      </div>
      <main className="cheatsheet mx-auto w-full max-w-6xl p-4 sm:p-6" data-testid="cheatsheet">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <h1 className="brand-title flex flex-1 items-center gap-2 text-3xl">
            <LangIcon id={lang} size={40} /> {t("cheatsheet.title", { lang: info.name })}
          </h1>
          <button className="btn btn-primary no-print" onClick={() => window.print()} data-testid="cheatsheet-print">
            🖨️ {t("cheatsheet.print")}
          </button>
        </div>
        <p className="muted mb-3">{t("cheatsheet.intro", { lang: info.name })}</p>
        <nav className="no-print mb-5 flex flex-wrap items-center gap-2" aria-label={t("cheatsheet.other")}>
          <span className="font-bold">{t("cheatsheet.other")}:</span>
          {LANG_IDS.filter((l) => l !== lang).map((l) => (
            <a key={l} className="btn" href={`#/cheatsheet/${l}`} data-testid={`cheatsheet-${l}`}>
              <LangIcon id={l} size={24} /> <span dir="ltr">{LANGUAGES[l].name}</span>
            </a>
          ))}
        </nav>
        <div className="cheatsheet-grid grid gap-4 md:grid-cols-2">
          {SECTIONS.map((id, i) => {
            const s = sheet[id];
            return (
              <section key={id} className="cheatsheet-card card flex flex-col p-4" style={{ borderTop: `6px solid ${info.card.bg}` }} aria-labelledby={`cs-${id}`}>
                <div className="mb-2 flex items-center gap-2">
                  <h2 id={`cs-${id}`} className="flex-1 text-lg font-bold">
                    {i + 1}. {t(`cheatsheet.sections.${id}`)}
                  </h2>
                  <button className="btn no-print" onClick={() => void tryIt(runnable(lang, s))} data-testid={`try-${id}`}>
                    ▶ {t("cheatsheet.tryIt")}
                  </button>
                </div>
                <pre dir="ltr" className="cheatsheet-code flex-1 overflow-x-auto rounded-xl p-3 text-[14px] leading-snug" style={{ background: "var(--surface-2)" }}>
                  <code>{s.code}</code>
                </pre>
              </section>
            );
          })}
        </div>
      </main>
    </div>
  );
}
