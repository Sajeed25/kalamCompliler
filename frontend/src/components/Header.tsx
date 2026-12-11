import { useTranslation } from "react-i18next";
import { navigate } from "../lib/router";
import { useSession } from "../lib/auth";
import { signOut } from "../lib/programSync";
import { useServerConfig } from "../lib/serverConfig";
import { useProgress } from "../lib/progress";
import { useSettings, updateSettings } from "../lib/settings";
import { UI_LANGUAGES, setUiLanguage } from "../i18n";
import { startTour } from "../lib/tour";
import SettingsMenu from "./SettingsMenu";
import Icon from "./Icon";
import UiIcon from "./UiIcon";
import type { ReactNode } from "react";

/** Labels that show from `sm` up; below that they stay readable by screen readers. */
const LABEL = "sr-only lg:not-sr-only text-sm";

export default function Header({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const session = useSession();
  const settings = useSettings();
  const server = useServerConfig(); // no backend (e.g. web hosting) = no accounts
  const avatar = useProgress().profile?.avatar;
  const dark = settings.theme === "dark";
  return (
    <header className="relative shrink-0" style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 px-2 py-2 sm:px-4">
        <a href="#/" className="me-1 flex min-w-0 items-center gap-2 rounded-lg px-1 no-underline sm:gap-3" aria-label="Kalam Compiler by Robokalam — home">
          <span className="flex items-center rounded-md dark:bg-white dark:px-1.5 dark:py-1">
            <img src={`${import.meta.env.BASE_URL}brand/robokalam-logo.webp`} alt="Robokalam" className="hidden h-8 w-auto sm:block" width={136} height={32} />
            <img src={`${import.meta.env.BASE_URL}brand/robokalam-globe.png`} alt="Robokalam" className="h-8 w-8 sm:hidden" width={32} height={32} />
          </span>
          <span aria-hidden="true" className="hidden h-7 w-px sm:block" style={{ background: "var(--border-strong)" }} />
          <span className="flex min-w-0 flex-col">
            <span className="brand-title whitespace-nowrap text-base leading-tight min-[400px]:text-lg sm:text-xl">Kalam Compiler</span>
            <span className="muted hidden whitespace-nowrap text-[11px] font-bold uppercase leading-tight tracking-wider md:block">{t("header.poweredBy")}</span>
          </span>
        </a>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{children}</div>
        <nav className="ms-auto flex flex-wrap items-center gap-1 sm:gap-1.5" aria-label={t("nav.label")}>
          <label className="relative hidden items-center xl:flex">
            <span className="sr-only">{t("settings.language")}</span>
            <span className="pointer-events-none absolute start-2.5 muted">
              <UiIcon name="globe" size={18} />
            </span>
            <select
              className="field btn-compact min-h-9 w-auto cursor-pointer py-1 ps-9 pe-2 text-sm font-bold"
              value={settings.uiLang}
              data-testid="ui-lang-quick"
              onChange={(e) => {
                const v = e.target.value as typeof settings.uiLang;
                updateSettings({ uiLang: v });
                void setUiLanguage(v);
              }}
            >
              {UI_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn btn-ghost btn-compact btn-icon hidden sm:inline-flex"
            aria-pressed={dark}
            aria-label={t("header.darkMode")}
            title={t("header.darkMode")}
            data-testid="theme-toggle"
            onClick={() => updateSettings({ theme: dark ? "light" : "dark" })}
          >
            <UiIcon name={dark ? "sun" : "moon"} />
          </button>
          <button className="btn btn-ghost btn-compact btn-icon hidden sm:inline-flex" aria-label={t("header.help")} title={t("header.help")} data-testid="help-button" onClick={startTour}>
            <UiIcon name="help" />
          </button>
          <a className="btn btn-compact px-2.5 lg:px-4" href="#/badges">
            <Icon name="medal" size={22} />
            <span className={LABEL}>{t("nav.badges")}</span>
          </a>
          {session ? (
            <>
              <a className="btn btn-compact" href={session.role === "teacher" ? "#/teacher" : session.role === "learner" ? "#/account" : "#/student"} data-testid="account-link">
                {session.role === "learner" && avatar ? (
                  <span aria-hidden="true">{avatar}</span>
                ) : (
                  <Icon name={session.role === "teacher" ? "facilitator" : session.role === "learner" ? "user" : "backpack"} size={22} />
                )}
                <span className="max-w-[10ch] truncate text-sm">{session.name}</span>
              </a>
              <button
                className="btn btn-compact px-2.5 lg:px-4"
                onClick={() => {
                  navigate("/");
                  void signOut();
                }}
                data-testid="logout"
              >
                <Icon name="logout" size={22} />
                <span className={LABEL}>{t("nav.logout")}</span>
              </button>
            </>
          ) : (
            <>
              {/* Sign up shows unless the server says personal accounts are off. Without a working
                  server the login page explains what's missing instead of hiding the buttons. */}
              {(server ? server.learner_signup === true : true) && (
                <a className="btn btn-primary btn-compact hidden sm:inline-flex" href="#/login?as=signup" data-testid="signup-link">
                  <Icon name="sparkle" size={22} />
                  <span className={LABEL}>{t("nav.signup")}</span>
                </a>
              )}
              <a className="btn btn-compact px-2.5 lg:px-4" href="#/login" data-testid="login-link">
                <Icon name="key" size={22} />
                <span className={LABEL}>{t("nav.login")}</span>
              </a>
            </>
          )}
          <SettingsMenu />
        </nav>
      </div>
      <div className="brand-stripe absolute inset-x-0 bottom-0" aria-hidden="true" />
    </header>
  );
}
