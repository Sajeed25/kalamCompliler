import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import { api, ApiError } from "../lib/api";
import { useSession } from "../lib/auth";
import { navigate } from "../lib/router";
import { signOut, syncPrograms } from "../lib/programSync";
import { KalamFace } from "./Mascot";
import Journey from "./Journey";
import { useProgress } from "../lib/progress";

/** A personal account's own page: what is saved, change password, delete the account. */
export default function AccountScreen() {
  const { t } = useTranslation();
  const session = useSession();
  const avatar = useProgress().profile?.avatar;
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    if (session?.role !== "learner") return;
    let live = true;
    void syncPrograms()
      .catch(() => undefined)
      .then(() => api<unknown[]>("/api/programs"))
      .then((list) => live && setCount(list.length))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [session?.role]);

  if (session?.role !== "learner") {
    return (
      <div className="flex min-h-full flex-col">
        <Header />
        <main className="mx-auto w-full max-w-md flex-1 px-4 py-10 text-center">
          <button
            className="btn btn-primary text-lg"
            onClick={() => navigate("/login?as=account")}
          >
            👤 {t("account.signIn")}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 py-6">
        <div className="flex flex-wrap items-center gap-4">
          {avatar ? (
            <a href="#/welcome" className="text-6xl no-underline" title={t("account.changeBuddy")} aria-label={t("account.changeBuddy")}>
              {avatar}
            </a>
          ) : (
            <KalamFace size={64} mood="happy" />
          )}
          <div>
            <h1 className="brand-title text-3xl">
              {t("account.hello", { name: session.name })}
            </h1>
            <p className="muted text-lg">{t("account.synced")}</p>
          </div>
        </div>
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-lg font-bold" data-testid="account-count">
            📁 {count === null ? "…" : t("account.programs", { count })}
          </p>
          <div className="flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => navigate("/")}>
              ▶ {t("account.startCoding")}
            </button>
            <button
              className="btn"
              onClick={() => {
                navigate("/");
                void signOut();
              }}
              data-testid="account-logout"
            >
              {t("nav.logout")}
            </button>
          </div>
        </div>
        <Journey />
        <a className="btn" href="#/welcome" data-testid="change-buddy">
          🎨 {t("account.changeBuddy")}
        </a>
        <ChangePassword />
        <DeleteAccount />
      </main>
    </div>
  );
}

function ChangePassword() {
  const { t } = useTranslation();
  const [old, setOld] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setMsg(null);
    if (next.length < 6)
      return setMsg({ ok: false, text: t("account.shortPassword") });
    if (next !== again)
      return setMsg({ ok: false, text: t("account.mismatch") });
    setBusy(true);
    try {
      await api("/api/auth/learner/password", {
        method: "PUT",
        body: { old_password: old, new_password: next },
      });
      setOld("");
      setNext("");
      setAgain("");
      setMsg({ ok: true, text: t("account.passwordChanged") });
    } catch (e) {
      if (e instanceof ApiError && e.status === 403)
        setMsg({ ok: false, text: t("account.wrongPassword") });
      else if (e instanceof ApiError && e.status === 422)
        setMsg({ ok: false, text: t("account.shortPassword") });
      else setMsg({ ok: false, text: t("login.serverProblem") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="card space-y-3 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      data-testid="change-password"
    >
      <h2 className="text-xl font-bold">🔑 {t("account.changePassword")}</h2>
      <input
        type="password"
        className="field"
        placeholder={t("account.currentPassword")}
        aria-label={t("account.currentPassword")}
        value={old}
        onChange={(e) => setOld(e.target.value)}
        required
        autoComplete="current-password"
      />
      <input
        type="password"
        className="field"
        placeholder={t("account.newPassword")}
        aria-label={t("account.newPassword")}
        value={next}
        onChange={(e) => setNext(e.target.value)}
        required
        autoComplete="new-password"
      />
      <input
        type="password"
        className="field"
        placeholder={t("account.again")}
        aria-label={t("account.again")}
        value={again}
        onChange={(e) => setAgain(e.target.value)}
        required
        autoComplete="new-password"
      />
      {msg && (
        <p
          className="rounded-xl p-2 font-bold"
          style={
            msg.ok
              ? { background: "var(--success-bg)" }
              : { color: "var(--danger)" }
          }
          role={msg.ok ? "status" : "alert"}
        >
          {msg.text}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={busy}>
        {t("account.changePassword")}
      </button>
    </form>
  );
}

function DeleteAccount() {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!window.confirm(t("account.deleteConfirm"))) return;
    setBusy(true);
    try {
      await api("/api/auth/learner/delete", { body: { password } });
      await signOut({ flush: false });
      navigate("/");
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 403
          ? t("account.wrongPassword")
          : t("login.serverProblem"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="card space-y-3 p-5"
      style={{ borderColor: "var(--danger)" }}
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      data-testid="delete-account"
    >
      <h2 className="text-xl font-bold">🗑️ {t("account.deleteTitle")}</h2>
      <p className="muted">{t("account.deleteHelp")}</p>
      <input
        type="password"
        className="field"
        placeholder={t("login.password")}
        aria-label={t("login.password")}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        autoComplete="current-password"
      />
      {error && (
        <p
          className="font-bold"
          style={{ color: "var(--danger)" }}
          role="alert"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        className="btn"
        style={{ color: "var(--danger)" }}
        disabled={busy}
      >
        {t("account.deleteButton")}
      </button>
    </form>
  );
}
