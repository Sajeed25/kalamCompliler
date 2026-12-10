import { useState } from "react";
import { useTranslation } from "react-i18next";
import Icon from "./Icon";
import { apiUrl } from "../runners/serverRunner";

type Check =
  | { kind: "checking" }
  | { kind: "no_server" }
  | { kind: "no_database" }
  | { kind: "database_error"; problem: string }
  | { kind: "ok" };

/** What /api/health says about this website's server and database. */
async function runCheck(): Promise<Check> {
  try {
    const res = await fetch(apiUrl("/api/health"), { cache: "no-store" });
    const data = res.ok ? await res.json().catch(() => null) : null;
    if (!data || data.server !== "kalam-node") return { kind: "no_server" };
    if (data.database === "connected") return { kind: "ok" };
    if (data.database === "not_configured") return { kind: "no_database" };
    return { kind: "database_error", problem: String(data.problem ?? "error") };
  } catch {
    return { kind: "no_server" };
  }
}

/**
 * Shown on the login page when this website can't do accounts yet. Learners get a friendly
 * way to keep coding; the website's admin gets a setup check with the exact fix.
 * (The admin part is in English on purpose: it's for whoever runs the hosting.)
 */
export default function AccountsOff() {
  const { t } = useTranslation();
  const [check, setCheck] = useState<Check | null>(null);

  return (
    <div className="card space-y-4 p-5 sm:p-6" data-testid="accounts-off">
      <div className="flex items-center gap-3">
        <Icon name="rocket" size={64} />
        <div>
          <h2 className="text-2xl font-bold">{t("accountsOff.title")}</h2>
          <p className="muted">{t("accountsOff.text")}</p>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <a className="btn btn-primary justify-center text-lg" href="#/">
          <Icon name="play" size={26} /> {t("account.startCoding")}
        </a>
        <a className="btn justify-center text-lg" href="#/blocks">
          <Icon name="blocks" size={26} /> {t("accountsOff.tryBlocks")}
        </a>
      </div>
      <details
        className="rounded-xl p-3"
        style={{ background: "var(--surface-2)" }}
        onToggle={(e) => {
          if ((e.target as HTMLDetailsElement).open && !check) {
            setCheck({ kind: "checking" });
            void runCheck().then(setCheck);
          }
        }}
      >
        <summary className="cursor-pointer font-bold" data-testid="setup-check">
          🛠️ {t("accountsOff.admin")}
        </summary>
        <div className="mt-3 space-y-2 text-[15px] leading-relaxed" dir="ltr" lang="en" data-testid="setup-result">
          {check?.kind === "checking" && <p>Checking this website's server…</p>}
          {check?.kind === "no_server" && (
            <>
              <p className="font-bold">❌ The Kalam server is not running. The site is being served as plain files, so logins can't work.</p>
              <p>In hPanel open this website's <b>Node.js app → Settings</b> (or Deployments → settings) and set:</p>
              <ul className="list-disc ps-6">
                <li>
                  Framework: <b>Express</b> (or <b>Other</b>) — not Vite or React
                </li>
                <li>
                  Node.js version: <b>22</b>
                </li>
                <li>
                  Root directory: <code>/</code> · Build command: <code>npm run build</code>
                </li>
                <li>
                  Entry file: <code>frontend/server.mjs</code> (start command <code>npm start</code>)
                </li>
                <li>
                  Output directory: <b>leave empty</b>
                </li>
              </ul>
              <p>
                Then press <b>Redeploy</b> and check the build log finishes. Remove any old files in <code>public_html</code>. When it works, <code>/api/health</code> shows{" "}
                <code>"server":"kalam-node"</code>.
              </p>
            </>
          )}
          {check?.kind === "no_database" && (
            <p>
              ⚠️ The Kalam server is running, but no database is set. Add the environment variable <code>KALAM_DATABASE_URL</code> ={" "}
              <code>mysql://USER:PASSWORD@localhost:3306/DATABASE</code> and redeploy.
            </p>
          )}
          {check?.kind === "database_error" && (
            <p>
              ⚠️ The Kalam server is running but can't open the database (error <code>{check.problem}</code>). Check the user, password, host and database name in{" "}
              <code>KALAM_DATABASE_URL</code> (write special characters in the password encoded, e.g. <code>@</code> → <code>%40</code>). The server tries again every 30
              seconds; the Runtime logs show the full message.
            </p>
          )}
          {check?.kind === "ok" && <p>✅ Server and database are connected. Reload this page.</p>}
        </div>
      </details>
    </div>
  );
}
