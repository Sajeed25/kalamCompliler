import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import Header from "./Header";
import { api, ApiError } from "../lib/api";
import { useServerConfig, useServerConfigState } from "../lib/serverConfig";
import AccountsOff from "./AccountsOff";
import {
  setSession,
  type LearnerSession,
  type StudentSession,
  type TeacherSession,
} from "../lib/auth";
import { navigate, routeQuery } from "../lib/router";
import { signOutDone } from "../lib/programSync";
import Icon from "./Icon";
import { KalamFace } from "./Mascot";

interface Roster {
  name: string;
  code: string;
  students: { id: number; name: string }[];
}

export default function LoginScreen() {
  const { t } = useTranslation();
  const [server, loaded] = useServerConfigState();
  const accountsOff = loaded && !server?.accounts_enabled;
  // Own accounts exist only where the server says so (the Node.js server sends learner_signup).
  const ownAccounts = typeof server?.learner_signup === "boolean";
  const as = routeQuery().get("as");
  const [picked, setWho] = useState<"student" | "learner" | "teacher" | null>(() =>
    as === "account" || as === "signup" ? "learner" : as === "class" ? "student" : as === "facilitator" ? "teacher" : null,
  );
  const wanted = picked ?? (ownAccounts ? "learner" : "student");
  const who = wanted === "learner" && !ownAccounts ? "student" : wanted;
  const tabs = [
    ...(ownAccounts ? [{ id: "learner" as const, icon: "user" as const, label: t("account.tab"), hint: t("login.learnerHint"), testid: "tab-account" }] : []),
    { id: "student" as const, icon: "backpack" as const, label: t("login.student"), hint: t("login.studentHint"), testid: "tab-class" },
    { id: "teacher" as const, icon: "facilitator" as const, label: t("login.teacher"), hint: t("login.teacherHint"), testid: "tab-facilitator" },
  ];
  return (
    <div className="flex min-h-full flex-col">
      <Header />
      <main className="mx-auto grid w-full max-w-5xl flex-1 items-start gap-6 px-4 py-8 lg:grid-cols-[2fr_3fr]">
        <aside className="relative overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-8" style={{ background: "linear-gradient(150deg, #024067 0%, #035a8f 55%, #01BCE1 130%)" }}>
          <div className="brand-stripe absolute inset-x-0 top-0" aria-hidden="true" />
          <span className="hidden lg:block">
            <KalamFace size={72} mood="party" />
          </span>
          <h1 className="brand-title text-2xl text-white sm:text-4xl lg:mt-3">{t("login.heroTitle")}</h1>
          <p className="mt-2 hidden text-lg opacity-90 sm:block">{t("login.heroText")}</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[15px] font-bold lg:mt-5 lg:block lg:space-y-2 lg:text-[17px]">
            {(["free", "noAds", "focus", "private"] as const).map((k, i) => (
              <li key={k} className="flex items-center gap-2">
                <Icon name={(["heart", "noads", "target", "lock"] as const)[i]} size={26} /> {t(`login.perks.${k}`)}
              </li>
            ))}
          </ul>
        </aside>
        <div>
          {accountsOff ? (
            <AccountsOff />
          ) : (
            <>
          <div className="mb-5 grid gap-2" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} role="tablist">
            {tabs.map((x) => (
              <button
                key={x.id}
                role="tab"
                aria-selected={who === x.id}
                className={`btn flex h-full flex-col items-center gap-0.5 px-2 py-3 text-center ${who === x.id ? "btn-primary" : ""}`}
                onClick={() => setWho(x.id)}
                data-testid={x.testid}
              >
                <Icon name={x.icon} size={36} />
                <span className="text-[17px] font-bold leading-tight">{x.label}</span>
                <span className="text-xs font-normal leading-tight opacity-80">{x.hint}</span>
              </button>
            ))}
          </div>
          {who === "student" ? <StudentLogin /> : who === "learner" ? <LearnerLogin startWith={as === "signup" ? "register" : "login"} /> : <TeacherLogin />}
            </>
          )}
          <p className="muted mt-6 text-center">{t("login.noLoginNeeded")}</p>
        </div>
      </main>
    </div>
  );
}

function StudentLogin() {
  const { t } = useTranslation();
  const [classCode, setClassCode] = useState("");
  const [roster, setRoster] = useState<Roster | null>(null);
  const [student, setStudent] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const findClass = async () => {
    setError(null);
    setBusy(true);
    try {
      setRoster(
        await api<Roster>(
          `/api/auth/class/${encodeURIComponent(classCode.trim().toUpperCase())}`,
        ),
      );
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 404
          ? t("login.classNotFound")
          : t("login.serverProblem"),
      );
    } finally {
      setBusy(false);
    }
  };

  const login = async (fullPin: string) => {
    if (!roster || !student) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{
        token: string;
        student: {
          id: number;
          name: string;
          class_code: string;
          class_name: string;
        };
      }>("/api/auth/student/login", {
        body: { class_code: roster.code, student_id: student.id, pin: fullPin },
      });
      const s: StudentSession = {
        role: "student",
        token: res.token,
        studentId: res.student.id,
        name: res.student.name,
        classCode: res.student.class_code,
        className: res.student.class_name,
      };
      await signOutDone();
      setSession(s);
      navigate("/student");
    } catch (e) {
      setPin("");
      setError(
        e instanceof ApiError && e.status === 429
          ? t("login.tooManyTries")
          : t("login.wrongPin"),
      );
    } finally {
      setBusy(false);
    }
  };

  const press = (d: string) => {
    if (busy) return;
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) void login(next);
  };

  if (!roster)
    return (
      <form
        className="card p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void findClass();
        }}
      >
        <label htmlFor="class-code" className="mb-2 block text-lg font-bold">
          1️⃣ {t("login.classCode")}
        </label>
        <input
          id="class-code"
          className="field text-center text-2xl font-bold uppercase tracking-[0.3em]"
          value={classCode}
          maxLength={8}
          onChange={(e) =>
            setClassCode(e.target.value.replace(/[^a-z0-9]/gi, ""))
          }
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="ABC123"
          data-testid="class-code"
        />
        {error && (
          <p
            className="mt-3 font-bold"
            style={{ color: "var(--danger)" }}
            role="alert"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary mt-4 w-full text-lg"
          disabled={classCode.length < 4 || busy}
        >
          {t("login.next")}{" "}
          <span className="inline-block rtl:-scale-x-100">→</span>
        </button>
      </form>
    );

  if (!student)
    return (
      <div className="card p-5">
        <h2 className="mb-1 text-lg font-bold">2️⃣ {t("login.pickName")}</h2>
        <p className="muted mb-4">{roster.name}</p>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {roster.students.map((s) => (
            <li key={s.id}>
              <button
                className="btn w-full text-lg"
                onClick={() => setStudent(s)}
              >
                {s.name}
              </button>
            </li>
          ))}
        </ul>
        {roster.students.length === 0 && <p>{t("login.emptyClass")}</p>}
        <button className="btn mt-4" onClick={() => setRoster(null)}>
          ← {t("common.back")}
        </button>
      </div>
    );

  return (
    <div className="card p-5 text-center">
      <h2 className="mb-1 text-lg font-bold">
        3️⃣ {t("login.enterPin", { name: student.name })}
      </h2>
      <div
        className="my-4 flex justify-center gap-3"
        aria-label={t("login.pinProgress", { count: pin.length })}
        role="status"
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="flex h-14 w-12 items-center justify-center rounded-xl text-3xl"
            style={{
              border: "3px solid var(--border)",
              background: "var(--surface-2)",
            }}
          >
            {i < pin.length ? "●" : ""}
          </span>
        ))}
      </div>
      {error && (
        <p
          className="mb-3 font-bold"
          style={{ color: "var(--danger)" }}
          role="alert"
        >
          {error}
        </p>
      )}
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button
            key={d}
            className="btn h-16 text-2xl"
            onClick={() => press(d)}
            data-testid={`pin-${d}`}
          >
            {d}
          </button>
        ))}
        <button
          className="btn h-16 text-xl"
          onClick={() => setPin(pin.slice(0, -1))}
          aria-label={t("login.deleteDigit")}
        >
          ⌫
        </button>
        <button
          className="btn h-16 text-2xl"
          onClick={() => press("0")}
          data-testid="pin-0"
        >
          0
        </button>
        <button
          className="btn h-16 text-lg"
          onClick={() => {
            setStudent(null);
            setPin("");
          }}
        >
          ←
        </button>
      </div>
      <input
        className="sr-only"
        aria-label={t("login.pinTyping")}
        inputMode="numeric"
        value=""
        onChange={() => {}}
        onKeyDown={(e) => {
          if (/^\d$/.test(e.key)) press(e.key);
          if (e.key === "Backspace") setPin(pin.slice(0, -1));
        }}
      />
    </div>
  );
}

const NAME_A = ["happy", "brave", "swift", "clever", "sunny", "cosmic", "mighty", "jolly", "bright", "lucky", "turbo", "pixel"];
const NAME_B = ["panda", "tiger", "rocket", "coder", "falcon", "dolphin", "robot", "comet", "koala", "owl", "otter", "lion"];
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
/** A fun, anonymous username such as "brave.panda42" (never the child's real name). */
const funUsername = () => `${pick(NAME_A)}.${pick(NAME_B)}${10 + Math.floor(Math.random() * 90)}`;
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,19}$/;

/** A personal account: username + password. No email, real name or class needed. */
function LearnerLogin({ startWith }: { startWith: "login" | "register" }) {
  const { t } = useTranslation();
  const server = useServerConfig();
  const canSignUp = server?.learner_signup === true;
  const [picked, setMode] = useState<"login" | "register">(startWith);
  const mode = canSignUp ? picked : "login";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const user = username.trim().toLowerCase();
  const register = mode === "register";
  const checks = [
    { id: "username", ok: USERNAME_RE.test(user) },
    { id: "password", ok: password.length >= 6 && password.toLowerCase() !== user },
    { id: "match", ok: again.length > 0 && password === again },
  ];

  const submit = async () => {
    setError(null);
    if (register) {
      if (!checks[0].ok) return setError(t("account.badUsername"));
      if (!checks[1].ok) return setError(t("account.shortPassword"));
      if (!checks[2].ok) return setError(t("account.mismatch"));
    }
    setBusy(true);
    try {
      const res = await api<{ token: string; learner: { id: number; username: string } }>(register ? "/api/auth/learner/register" : "/api/auth/learner/login", {
        body: { username: user, password },
      });
      const s: LearnerSession = { role: "learner", token: res.token, learnerId: res.learner.id, name: res.learner.username };
      await signOutDone();
      setSession(s);
      navigate(register ? "/welcome" : "/");
    } catch (e) {
      if (!(e instanceof ApiError) || e.status === 0) setError(t("login.serverProblem"));
      else if (e.status === 401) setError(t("account.badLogin"));
      else if (e.status === 409) setError(t("account.taken"));
      else if (e.status === 429) setError(t("login.tooManyTries"));
      else if (e.status === 403) setError(t("account.signupOff"));
      else setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const switchTo = (m: "login" | "register") => {
    setMode(m);
    setError(null);
  };

  return (
    <form
      className="card space-y-4 p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      data-testid="account-form"
    >
      {canSignUp && (
        <div className="grid grid-cols-2 gap-1 rounded-2xl p-1" style={{ background: "var(--surface-2)" }} role="group">
          <button type="button" className={`btn border-0 ${register ? "btn-primary" : ""}`} aria-pressed={register} onClick={() => switchTo("register")} data-testid="mode-register">
            ✨ {t("account.newHere")}
          </button>
          <button type="button" className={`btn border-0 ${!register ? "btn-primary" : ""}`} aria-pressed={!register} onClick={() => switchTo("login")} data-testid="mode-login">
            🔑 {t("account.haveOne")}
          </button>
        </div>
      )}
      <div>
        <h2 className="text-2xl font-bold">{register ? t("account.createTitle") : t("account.welcomeBack")}</h2>
        <p className="muted">{register ? t("account.intro") : t("account.loginIntro")}</p>
      </div>
      <div>
        <label className="mb-1 block font-bold" htmlFor="l-user">
          {t("account.username")}
        </label>
        <div className="flex gap-2">
          <input
            id="l-user"
            className="field flex-1"
            dir="ltr"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, "").toLowerCase())}
            required
            maxLength={20}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={register ? "brave.panda42" : ""}
          />
          {register && (
            <button type="button" className="btn" onClick={() => setUsername(funUsername())} title={t("account.dice")} aria-label={t("account.dice")} data-testid="username-dice">
              🎲
            </button>
          )}
        </div>
        {register && <p className="muted mt-1 text-sm">{t("account.usernameHelp")}</p>}
      </div>
      <div>
        <label className="mb-1 block font-bold" htmlFor="l-pass">
          {t("login.password")}
        </label>
        <div className="flex gap-2">
          <input
            id="l-pass"
            type={show ? "text" : "password"}
            className="field flex-1"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete={register ? "new-password" : "current-password"}
          />
          <button type="button" className="btn" onClick={() => setShow(!show)} aria-pressed={show} aria-label={show ? t("account.hide") : t("account.show")} title={show ? t("account.hide") : t("account.show")}>
            {show ? "🙈" : "👁️"}
          </button>
        </div>
      </div>
      {register && (
        <div>
          <label className="mb-1 block font-bold" htmlFor="l-again">
            {t("account.again")}
          </label>
          <input id="l-again" type={show ? "text" : "password"} className="field" dir="ltr" value={again} onChange={(e) => setAgain(e.target.value)} required autoComplete="new-password" />
          <ul className="mt-3 space-y-1 text-[15px]" aria-live="polite" data-testid="signup-checks">
            {checks.map((c) => (
              <li key={c.id} className={c.ok ? "font-bold" : "muted"}>
                <span aria-hidden="true">{c.ok ? "✅" : "⚪"}</span> {t(`account.checks.${c.id}`)}
              </li>
            ))}
          </ul>
        </div>
      )}
      {error && (
        <p className="font-bold" style={{ color: "var(--danger)" }} role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary w-full text-lg" disabled={busy} data-testid="account-submit">
        {register ? `🚀 ${t("account.create")}` : t("account.signIn")}
      </button>
      {register ? (
        <p className="muted text-center text-sm">🔒 {t("account.privacy")}</p>
      ) : (
        <p className="muted text-center text-sm">🔑 {t("account.forgot")}</p>
      )}
    </form>
  );
}

function TeacherLogin() {
  const { t } = useTranslation();
  const server = useServerConfig();
  const setup = !!server?.setup_needed;
  const [mode, setMode] = useState<"login" | "register">("login");
  useEffect(() => {
    if (setup) setMode("register");
  }, [setup]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await api<{
        token: string;
        teacher: { id: number; name: string; email: string; is_admin: boolean };
      }>(
        mode === "login"
          ? "/api/auth/teacher/login"
          : "/api/auth/teacher/register",
        {
          body:
            mode === "login"
              ? { email, password }
              : { name, email, password, invite_code: invite },
        },
      );
      const s: TeacherSession = {
        role: "teacher",
        token: res.token,
        teacherId: res.teacher.id,
        name: res.teacher.name,
        email: res.teacher.email,
        isAdmin: res.teacher.is_admin,
      };
      await signOutDone();
      setSession(s);
      navigate("/teacher");
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.status === 401
            ? t("login.badPassword")
            : e.status === 429
              ? t("login.tooManyTries")
              : e.message
          : t("login.serverProblem"),
      );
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
    >
      {mode === "register" && (
        <div>
          <label className="mb-1 block font-bold" htmlFor="t-name">
            {t("login.yourName")}
          </label>
          <input
            id="t-name"
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={60}
          />
        </div>
      )}
      <div>
        <label className="mb-1 block font-bold" htmlFor="t-email">
          {t("login.email")}
        </label>
        <input
          id="t-email"
          type="email"
          className="field"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="username"
        />
      </div>
      <div>
        <label className="mb-1 block font-bold" htmlFor="t-pass">
          {t("login.password")}
        </label>
        <input
          id="t-pass"
          type="password"
          className="field"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={mode === "register" ? 8 : 1}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
        />
      </div>
      {setup && (
        <p
          className="rounded-xl p-3 font-bold"
          style={{ background: "var(--info-bg)" }}
          role="status"
          data-testid="setup-note"
        >
          🛠️ {t("login.firstSetup")}
        </p>
      )}
      {mode === "register" && !setup && (
        <div>
          <label className="mb-1 block font-bold" htmlFor="t-invite">
            {t("login.inviteCode")}
          </label>
          <input
            id="t-invite"
            className="field"
            value={invite}
            onChange={(e) => setInvite(e.target.value)}
          />
          <p className="muted mt-1 text-sm">{t("login.inviteHelp")}</p>
        </div>
      )}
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
        className="btn btn-primary w-full text-lg"
        disabled={busy}
      >
        {mode === "login" ? t("login.signIn") : t("login.createAccount")}
      </button>
      <button
        type="button"
        className="btn w-full"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? t("login.needAccount") : t("login.haveAccount")}
      </button>
    </form>
  );
}
