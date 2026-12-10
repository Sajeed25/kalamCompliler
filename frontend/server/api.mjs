// Kalam classroom API for Node.js hosting (e.g. Hostinger Web apps + MySQL).
// Same endpoints as the Python backend, except that programs are run in the student's
// browser: the browser sends each test's output, and this server compares it with the
// teacher's expected output and stores the result.
import { createHash } from "node:crypto";
import { openDatabase } from "./db.mjs";
import { RateLimiter, hashSecret, makeToken, newClassCode, newPin, newSecret, newSlug, readToken, verifySecret } from "./security.mjs";

const LANGS = new Set(["python", "c", "cpp", "java", "javascript"]);
// Keep in step with AVATARS in src/lib/progress.ts.
const AVATARS = ["🦊", "🐼", "🐯", "🦁", "🐸", "🐙", "🦄", "🐧", "🦉", "🐢", "🐝", "🐬", "🤖", "🚀", "⭐", "🌈"];
// Usernames for personal accounts: no email or real name needed. Lower-case so "Asha" = "asha".
const USERNAME = /^[a-z0-9][a-z0-9._-]{2,19}$/;
const MAX_PROGRAMS_PER_LANG = 50;
const EMAIL = /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/;
const MAX_CODE = 64 * 1024;
const now = () => new Date().toISOString();

class HttpError extends Error {
  constructor(status, detail) {
    super(typeof detail === "string" ? detail : detail.message);
    this.status = status;
    this.detail = detail;
  }
}

/** Same rules as the Python grader: ignore \r, spaces at line ends and blank lines at the end. */
export function normalize(text) {
  const lines = String(text).replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines.join("\n");
}
export const sha256 = (s) => createHash("sha256").update(s, "utf8").digest("hex");

function matches(actual, expected, mode) {
  const a = normalize(actual);
  const e = normalize(expected);
  return mode === "contains" ? a.includes(e) : a === e;
}

function str(v, max, name, { min = 0, trim = true } = {}) {
  if (typeof v !== "string") throw new HttpError(422, `${name} must be text`);
  const s = trim ? v.trim() : v;
  if (s.length < min || s.length > max) throw new HttpError(422, `${name} must be ${min}–${max} characters`);
  return s;
}

export async function createApi(env = process.env) {
  const db = await openDatabase(env.KALAM_DATABASE_URL);
  if (!db) return null;
  const limiter = new RateLimiter();

  // Signing secret: from the environment, or generated once and kept in the database.
  let secret = env.KALAM_SECRET_KEY;
  if (!secret) {
    const row = await db.get("SELECT v FROM settings WHERE k = ?", ["secret_key"]);
    secret = row?.v ?? newSecret();
    if (!row) await db.run("INSERT INTO settings (k, v) VALUES (?, ?)", ["secret_key", secret]);
  }

  // Optional admin from the environment: created, or made admin with this password (recovery).
  if (env.KALAM_ADMIN_EMAIL && env.KALAM_ADMIN_PASSWORD) {
    const email = env.KALAM_ADMIN_EMAIL.trim().toLowerCase();
    const hash = await hashSecret(env.KALAM_ADMIN_PASSWORD);
    const existing = await db.get("SELECT id FROM teachers WHERE email = ?", [email]);
    if (existing) await db.run("UPDATE teachers SET is_admin = 1, password_hash = ? WHERE id = ?", [hash, existing.id]);
    else await db.run("INSERT INTO teachers (name, email, password_hash, is_admin, created_at) VALUES (?, ?, ?, 1, ?)", ["Admin", email, hash, now()]);
  }

  async function inviteCode() {
    const row = await db.get("SELECT v FROM settings WHERE k = ?", ["invite_code"]);
    return row?.v ?? env.KALAM_TEACHER_INVITE_CODE ?? "";
  }

  // ---------------------------------------------------------------- helpers
  async function currentUser(req) {
    const h = req.headers.authorization ?? "";
    if (!/^bearer /i.test(h)) return null;
    const parsed = readToken(secret, h.slice(7).trim());
    if (!parsed) throw new HttpError(401, "Session expired, please log in again");
    const table = { teacher: "teachers", student: "students", learner: "learners" }[parsed.role];
    const user = await db.get(`SELECT * FROM ${table} WHERE id = ?`, [parsed.id]);
    if (!user) throw new HttpError(401, "Account not found");
    return { ...user, role: parsed.role };
  }
  const teacherOnly = (u) => {
    if (u?.role !== "teacher") throw new HttpError(403, "Teachers only");
    return u;
  };
  const studentOnly = (u) => {
    if (u?.role !== "student") throw new HttpError(403, "Students only");
    return u;
  };
  const anyUser = (u) => {
    if (!u) throw new HttpError(401, "Please log in");
    return u;
  };
  /** Students and personal accounts keep stars and badges on the server. */
  const progressOwner = (u) => {
    if (u?.role === "student") return { table: "students", row: u };
    if (u?.role === "learner") return { table: "learners", row: u };
    throw new HttpError(403, "Students only");
  };
  const learnerOnly = (u) => {
    if (u?.role !== "learner") throw new HttpError(403, "Personal accounts only");
    return u;
  };
  const learnerOut = (l) => ({ id: l.id, username: l.username });
  const signupOpen = () => String(env.KALAM_LEARNER_SIGNUP ?? "true").toLowerCase() !== "false";
  const teacherOut = (t) => ({ id: t.id, name: t.name, email: t.email, is_admin: !!Number(t.is_admin) });

  async function ownClass(teacher, classId) {
    const c = await db.get("SELECT * FROM classrooms WHERE id = ?", [classId]);
    if (!c || (c.teacher_id !== teacher.id && !Number(teacher.is_admin))) throw new HttpError(404, "Class not found");
    return c;
  }
  async function ownStudent(teacher, studentId) {
    const s = await db.get("SELECT * FROM students WHERE id = ?", [studentId]);
    if (!s) throw new HttpError(404, "Student not found");
    await ownClass(teacher, s.class_id);
    return s;
  }
  async function examInfo(a, studentId) {
    if (!a.exam_minutes) return null;
    const row = studentId ? await db.get("SELECT started_at FROM exam_starts WHERE assignment_id = ? AND student_id = ?", [a.id, studentId]) : null;
    const started = row?.started_at ?? null;
    return {
      minutes: Number(a.exam_minutes),
      block_paste: !!Number(a.block_paste),
      started_at: started,
      ends_at: started ? new Date(Date.parse(started) + Number(a.exam_minutes) * 60_000).toISOString() : null,
    };
  }
  async function assignmentOut(a, { student = null } = {}) {
    let tests = JSON.parse(a.tests_json || "[]");
    const exam = await examInfo(a, student?.id);
    const base = {
      id: a.id,
      class_id: a.class_id,
      title: a.title,
      language: a.language,
      match_mode: a.match_mode,
      exam_minutes: a.exam_minutes ? Number(a.exam_minutes) : null,
      block_paste: !!Number(a.block_paste),
      created_at: a.created_at,
      exam,
    };
    if (!student) return { ...base, instructions: a.instructions, starter_code: a.starter_code, tests };
    if (exam && !exam.started_at) return { ...base, instructions: "", starter_code: "", tests: [] }; // exam not started yet
    // Students never get secret expected outputs: exact-match secrets come as a fingerprint.
    tests = tests.map((t) =>
      !t.hidden
        ? t
        : a.match_mode === "exact"
          ? { input: t.input, expected: "", hidden: true, expected_sha256: sha256(normalize(t.expected)) }
          : { input: t.input, expected: "", hidden: true },
    );
    return { ...base, instructions: a.instructions, starter_code: a.starter_code, tests };
  }
  async function loadAssignment(user, id) {
    const a = await db.get("SELECT * FROM assignments WHERE id = ?", [id]);
    if (!a || !user) throw new HttpError(404, "Assignment not found");
    if (user.role === "student") {
      if (user.class_id !== a.class_id) throw new HttpError(404, "Assignment not found");
    } else await ownClass(user, a.class_id);
    return a;
  }
  function validTests(tests) {
    if (!Array.isArray(tests) || tests.length > 20) throw new HttpError(422, "At most 20 tests");
    return tests.map((t) => ({
      input: str(t?.input ?? "", 10_000, "input", { trim: false }),
      expected: str(t?.expected ?? "", 20_000, "expected", { trim: false }),
      hidden: !!t?.hidden,
    }));
  }
  function validAssignment(body) {
    if (!LANGS.has(body.language)) throw new HttpError(422, "language must be python, c, cpp or java");
    const exam = body.exam_minutes == null || body.exam_minutes === "" ? null : Number(body.exam_minutes);
    if (exam !== null && !(Number.isInteger(exam) && exam >= 1 && exam <= 300)) throw new HttpError(422, "exam_minutes must be 1–300");
    return {
      title: str(body.title, 120, "title", { min: 1 }),
      instructions: str(body.instructions ?? "", 5000, "instructions", { trim: false }),
      language: body.language,
      starter_code: str(body.starter_code ?? "", MAX_CODE, "starter_code", { trim: false }),
      tests: validTests(body.tests ?? []),
      match_mode: body.match_mode === "contains" ? "contains" : "exact",
      exam_minutes: exam,
      block_paste: !!body.block_paste,
    };
  }
  /** Compare the outputs the browser produced with the expected outputs. */
  function grade(a, outputs) {
    const tests = JSON.parse(a.tests_json || "[]");
    const byIndex = new Map((Array.isArray(outputs) ? outputs : []).map((o) => [Number(o?.index), o]));
    return tests.map((t, i) => {
      const o = byIndex.get(i) ?? { problem: "error" };
      const problem = ["timeout", "error", "output-limit", "compile"].includes(o.problem) ? o.problem : undefined;
      const actual = typeof o.actual === "string" ? o.actual.slice(0, 64 * 1024) : "";
      const passed = !problem && matches(actual, t.expected, a.match_mode);
      const r = { index: i, hidden: !!t.hidden, passed };
      if (problem) r.problem = problem;
      if (!t.hidden) Object.assign(r, { input: t.input, expected: t.expected, actual: actual.slice(-2000) });
      return r;
    });
  }
  async function latestSubmissions(a) {
    const students = await db.all("SELECT id, name FROM students WHERE class_id = ? ORDER BY name", [a.class_id]);
    const subs = await db.all("SELECT * FROM submissions WHERE assignment_id = ? ORDER BY created_at DESC, id DESC", [a.id]);
    const latest = new Map();
    const attempts = new Map();
    for (const s of subs) {
      if (!latest.has(s.student_id)) latest.set(s.student_id, s);
      attempts.set(s.student_id, (attempts.get(s.student_id) ?? 0) + 1);
    }
    return students.map((st) => {
      const s = latest.get(st.id);
      return {
        student_id: st.id,
        student_name: st.name,
        submitted_at: s?.created_at ?? null,
        passed: s ? Number(s.passed) : 0,
        total: s ? Number(s.total) : 0,
        attempts: attempts.get(st.id) ?? 0,
        code: s?.code ?? null,
        results: s ? JSON.parse(s.results_json) : null,
      };
    });
  }

  // ---------------------------------------------------------------- routes
  const routes = [];
  const route = (method, pattern, handler) => {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "$");
    routes.push({ method, re, keys, handler });
  };

  route("GET", "/api/health", async () => ({ ok: true }));
  route("GET", "/api/config", async () => ({
    share_enabled: true,
    accounts_enabled: true,
    learner_signup: signupOpen(),
    executor: "browser", // programs run in the student's browser on this kind of hosting
    grading: "browser",
    setup_needed: !Number((await db.get("SELECT COUNT(*) AS n FROM teachers")).n),
    limits: { cpu_seconds: 5, memory_mb: 128, max_output_kb: 64, min_seconds_between_runs: 0 },
  }));

  // ---- auth
  route("POST", "/api/auth/teacher/register", async ({ body, ip }) => {
    if (!limiter.allow(`register:${ip}`, 10, 3600)) throw new HttpError(429, "Too many tries");
    const name = str(body.name, 60, "name", { min: 1 });
    const email = str(body.email, 200, "email").toLowerCase();
    if (!EMAIL.test(email)) throw new HttpError(422, "email: not a valid email address");
    const password = str(body.password ?? "", 200, "password", { min: 8, trim: false });
    const first = !Number((await db.get("SELECT COUNT(*) AS n FROM teachers")).n);
    if (!first) {
      const invite = await inviteCode();
      if (!invite) throw new HttpError(403, "Teacher sign-up is turned off. Ask your Kalam admin for an account.");
      if (String(body.invite_code ?? "").trim() !== invite) throw new HttpError(403, "That school invite code is not right.");
    }
    if (await db.get("SELECT id FROM teachers WHERE email = ?", [email])) throw new HttpError(409, "An account with this email already exists.");
    // The very first account on a new installation becomes the admin.
    const r = await db.run("INSERT INTO teachers (name, email, password_hash, is_admin, created_at) VALUES (?, ?, ?, ?, ?)", [name, email, await hashSecret(password), first ? 1 : 0, now()]);
    const t = await db.get("SELECT * FROM teachers WHERE id = ?", [r.id]);
    return { token: makeToken(secret, "teacher", t.id, 24 * 7), teacher: teacherOut(t) };
  });

  route("POST", "/api/auth/teacher/login", async ({ body }) => {
    const email = str(body.email ?? "", 200, "email").toLowerCase();
    const key = `login:t:${email}`;
    if (!limiter.allow(key, 8, 600)) throw new HttpError(429, "Too many tries");
    const t = await db.get("SELECT * FROM teachers WHERE email = ?", [email]);
    if (!t || !(await verifySecret(t.password_hash, String(body.password ?? "")))) throw new HttpError(401, "Wrong email or password");
    limiter.clear(key);
    return { token: makeToken(secret, "teacher", t.id, 24 * 7), teacher: teacherOut(t) };
  });

  route("GET", "/api/auth/class/:code", async ({ params, ip }) => {
    if (!limiter.allow(`roster:${ip}`, 120, 600)) throw new HttpError(429, "Too many tries");
    const c = await db.get("SELECT * FROM classrooms WHERE code = ?", [params.code.trim().toUpperCase()]);
    if (!c) throw new HttpError(404, "Class not found");
    const students = await db.all("SELECT id, name FROM students WHERE class_id = ?", [c.id]);
    students.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    return { name: c.name, code: c.code, students };
  });

  route("POST", "/api/auth/student/login", async ({ body }) => {
    const sid = Number(body.student_id);
    if (!/^\d{4}$/.test(String(body.pin ?? ""))) throw new HttpError(422, "pin: must be 4 digits");
    const key = `login:s:${sid}`;
    if (!limiter.allow(key, 8, 600)) throw new HttpError(429, "Too many tries");
    const s = await db.get("SELECT * FROM students WHERE id = ?", [sid]);
    const c = s ? await db.get("SELECT * FROM classrooms WHERE id = ?", [s.class_id]) : null;
    if (!s || !c || c.code !== String(body.class_code ?? "").trim().toUpperCase() || !(await verifySecret(s.pin_hash, body.pin))) throw new HttpError(401, "Wrong PIN");
    limiter.clear(key);
    return { token: makeToken(secret, "student", s.id, 12), student: { id: s.id, name: s.name, class_code: c.code, class_name: c.name } };
  });

  // ---- personal accounts (anyone, no teacher needed)
  route("POST", "/api/auth/learner/register", async ({ body, ip }) => {
    if (!signupOpen()) throw new HttpError(403, "Sign-up is turned off on this server.");
    if (!limiter.allow(`lregister:${ip}`, 20, 3600)) throw new HttpError(429, "Too many tries");
    const username = str(body.username ?? "", 20, "username").toLowerCase();
    if (!USERNAME.test(username)) throw new HttpError(422, "username: 3–20 letters, numbers, dots, dashes or underscores");
    const password = str(body.password ?? "", 200, "password", { min: 6, trim: false });
    if (password.toLowerCase() === username) throw new HttpError(422, "password: must not be the same as the username");
    if (await db.get("SELECT id FROM learners WHERE username = ?", [username])) throw new HttpError(409, "That username is taken. Try another one.");
    const r = await db.run("INSERT INTO learners (username, password_hash, progress_json, created_at, last_login_at) VALUES (?, ?, ?, ?, ?)", [username, await hashSecret(password), "{}", now(), now()]);
    return { token: makeToken(secret, "learner", r.id, 24 * 30), learner: { id: r.id, username } };
  });

  route("POST", "/api/auth/learner/login", async ({ body }) => {
    const username = str(body.username ?? "", 40, "username").toLowerCase();
    const key = `login:l:${username}`;
    if (!limiter.allow(key, 8, 600)) throw new HttpError(429, "Too many tries");
    const l = await db.get("SELECT * FROM learners WHERE username = ?", [username]);
    if (!l || !(await verifySecret(l.password_hash, String(body.password ?? "")))) throw new HttpError(401, "Wrong username or password");
    limiter.clear(key);
    await db.run("UPDATE learners SET last_login_at = ? WHERE id = ?", [now(), l.id]);
    return { token: makeToken(secret, "learner", l.id, 24 * 30), learner: learnerOut(l) };
  });

  route("PUT", "/api/auth/learner/password", async ({ user, body }) => {
    const l = learnerOnly(user);
    if (!limiter.allow(`lpass:${l.id}`, 8, 600)) throw new HttpError(429, "Too many tries");
    if (!(await verifySecret(l.password_hash, String(body.old_password ?? "")))) throw new HttpError(403, "Your current password is not right"); // not 401: that would log the user out
    const password = str(body.new_password ?? "", 200, "new_password", { min: 6, trim: false });
    if (password.toLowerCase() === l.username) throw new HttpError(422, "password: must not be the same as the username");
    await db.run("UPDATE learners SET password_hash = ? WHERE id = ?", [await hashSecret(password), l.id]);
    return { ok: true };
  });

  // Deleting an account removes everything stored for it (privacy).
  route("POST", "/api/auth/learner/delete", async ({ user, body }) => {
    const l = learnerOnly(user);
    if (!(await verifySecret(l.password_hash, String(body.password ?? "")))) throw new HttpError(403, "Your password is not right");
    await db.run("DELETE FROM programs WHERE owner = ?", [`learner:${l.id}`]);
    await db.run("DELETE FROM learners WHERE id = ?", [l.id]);
    return { ok: true };
  });

  route("GET", "/api/auth/me", async ({ user }) => {
    if (!user) return { role: null };
    if (user.role === "teacher") return { role: "teacher", ...teacherOut(user) };
    if (user.role === "learner") return { role: "learner", ...learnerOut(user) };
    const c = await db.get("SELECT * FROM classrooms WHERE id = ?", [user.class_id]);
    return { role: "student", id: user.id, name: user.name, class_code: c?.code ?? "", class_name: c?.name ?? "" };
  });

  // ---- classes & students
  route("GET", "/api/classes", async ({ user }) => {
    const t = teacherOnly(user);
    const rows = await db.all(
      "SELECT c.id, c.name, c.code, COUNT(s.id) AS student_count FROM classrooms c LEFT JOIN students s ON s.class_id = c.id WHERE c.teacher_id = ? GROUP BY c.id, c.name, c.code, c.created_at ORDER BY c.created_at DESC",
      [t.id],
    );
    return rows.map((r) => ({ ...r, student_count: Number(r.student_count) }));
  });
  route("POST", "/api/classes", async ({ user, body }) => {
    const t = teacherOnly(user);
    const name = str(body.name, 80, "name", { min: 1 });
    let code = newClassCode();
    for (let i = 0; i < 10 && (await db.get("SELECT id FROM classrooms WHERE code = ?", [code])); i++) code = newClassCode();
    const r = await db.run("INSERT INTO classrooms (name, code, teacher_id, created_at) VALUES (?, ?, ?, ?)", [name, code, t.id, now()]);
    return { id: r.id, name, code, student_count: 0 };
  });
  route("GET", "/api/classes/:id", async ({ user, params }) => {
    const c = await ownClass(teacherOnly(user), Number(params.id));
    const students = await db.all("SELECT id, name FROM students WHERE class_id = ? ORDER BY name", [c.id]);
    const assignments = await db.all("SELECT * FROM assignments WHERE class_id = ? ORDER BY created_at DESC, id DESC", [c.id]);
    return {
      class: { id: c.id, name: c.name, code: c.code, student_count: students.length },
      students,
      assignments: await Promise.all(assignments.map((a) => assignmentOut(a))),
    };
  });
  route("DELETE", "/api/classes/:id", async ({ user, params }) => {
    const c = await ownClass(teacherOnly(user), Number(params.id));
    const aids = (await db.all("SELECT id FROM assignments WHERE class_id = ?", [c.id])).map((r) => r.id);
    for (const aid of aids) {
      await db.run("DELETE FROM submissions WHERE assignment_id = ?", [aid]);
      await db.run("DELETE FROM exam_starts WHERE assignment_id = ?", [aid]);
    }
    await db.run("DELETE FROM assignments WHERE class_id = ?", [c.id]);
    for (const st of await db.all("SELECT id FROM students WHERE class_id = ?", [c.id])) await db.run("DELETE FROM programs WHERE owner = ?", [`student:${st.id}`]);
    await db.run("DELETE FROM students WHERE class_id = ?", [c.id]);
    await db.run("DELETE FROM classrooms WHERE id = ?", [c.id]);
    return { ok: true };
  });
  route("POST", "/api/classes/:id/students", async ({ user, params, body }) => {
    const c = await ownClass(teacherOnly(user), Number(params.id));
    if (!Array.isArray(body.names) || !body.names.length || body.names.length > 100) throw new HttpError(422, "names: 1–100 names");
    const existing = new Set((await db.all("SELECT name FROM students WHERE class_id = ?", [c.id])).map((r) => r.name));
    const created = [];
    for (const raw of body.names) {
      let name = String(raw).replace(/\s+/g, " ").trim().slice(0, 40);
      if (!name) continue;
      const base = name;
      for (let i = 2; existing.has(name); i++) name = `${base} ${i}`; // two "Ravi"s become "Ravi" and "Ravi 2"
      existing.add(name);
      const pin = newPin();
      const r = await db.run("INSERT INTO students (class_id, name, pin_hash, progress_json, created_at) VALUES (?, ?, ?, ?, ?)", [c.id, name, await hashSecret(pin), "{}", now()]);
      created.push({ id: r.id, name, pin });
    }
    return created;
  });
  route("POST", "/api/students/:id/reset-pin", async ({ user, params }) => {
    const s = await ownStudent(teacherOnly(user), Number(params.id));
    const pin = newPin();
    await db.run("UPDATE students SET pin_hash = ? WHERE id = ?", [await hashSecret(pin), s.id]);
    return { pin };
  });
  route("DELETE", "/api/students/:id", async ({ user, params }) => {
    const s = await ownStudent(teacherOnly(user), Number(params.id));
    await db.run("DELETE FROM submissions WHERE student_id = ?", [s.id]);
    await db.run("DELETE FROM exam_starts WHERE student_id = ?", [s.id]);
    await db.run("DELETE FROM programs WHERE owner = ?", [`student:${s.id}`]);
    await db.run("DELETE FROM students WHERE id = ?", [s.id]);
    return { ok: true };
  });
  route("GET", "/api/students/:id/progress", async ({ user, params }) => {
    const s = await ownStudent(teacherOnly(user), Number(params.id));
    return JSON.parse(s.progress_json || "{}");
  });

  // Class report: stars, badges and assignment results per student (no rankings shown to students).
  route("GET", "/api/classes/:id/report", async ({ user, params }) => {
    const c = await ownClass(teacherOnly(user), Number(params.id));
    const students = await db.all("SELECT id, name, progress_json FROM students WHERE class_id = ? ORDER BY name", [c.id]);
    const assignments = await db.all("SELECT id FROM assignments WHERE class_id = ?", [c.id]);
    const best = await db.all(
      "SELECT s.student_id, s.assignment_id, MAX(CASE WHEN s.total > 0 AND s.passed = s.total THEN 1 ELSE 0 END) AS done FROM submissions s JOIN assignments a ON a.id = s.assignment_id WHERE a.class_id = ? GROUP BY s.student_id, s.assignment_id",
      [c.id],
    );
    return {
      class: { id: c.id, name: c.name, code: c.code },
      assignment_count: assignments.length,
      students: students.map((st) => {
        const p = JSON.parse(st.progress_json || "{}");
        const mine = best.filter((b) => b.student_id === st.id);
        return {
          id: st.id,
          name: st.name,
          stars: Object.values(p.stars ?? {}).reduce((a, b) => a + Number(b || 0), 0),
          badges: Object.keys(p.badges ?? {}).length,
          runs: Number(p.counters?.runs ?? 0),
          fixes: Number(p.counters?.fixes ?? 0),
          assignments_tried: mine.length,
          assignments_passed: mine.filter((b) => Number(b.done)).length,
        };
      }),
    };
  });

  // ---- assignments
  route("POST", "/api/classes/:id/assignments", async ({ user, params, body }) => {
    const c = await ownClass(teacherOnly(user), Number(params.id));
    const v = validAssignment(body);
    const r = await db.run(
      "INSERT INTO assignments (class_id, title, instructions, language, starter_code, tests_json, match_mode, exam_minutes, block_paste, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [c.id, v.title, v.instructions, v.language, v.starter_code, JSON.stringify(v.tests), v.match_mode, v.exam_minutes, v.block_paste ? 1 : 0, now(), now()],
    );
    return assignmentOut(await db.get("SELECT * FROM assignments WHERE id = ?", [r.id]));
  });
  route("GET", "/api/assignments/:id", async ({ user, params }) => {
    const a = await loadAssignment(user, Number(params.id));
    return assignmentOut(a, { student: user.role === "student" ? user : null });
  });
  route("PUT", "/api/assignments/:id", async ({ user, params, body }) => {
    const a = await loadAssignment(teacherOnly(user), Number(params.id));
    const v = validAssignment(body);
    await db.run(
      "UPDATE assignments SET title = ?, instructions = ?, language = ?, starter_code = ?, tests_json = ?, match_mode = ?, exam_minutes = ?, block_paste = ?, updated_at = ? WHERE id = ?",
      [v.title, v.instructions, v.language, v.starter_code, JSON.stringify(v.tests), v.match_mode, v.exam_minutes, v.block_paste ? 1 : 0, now(), a.id],
    );
    return assignmentOut(await db.get("SELECT * FROM assignments WHERE id = ?", [a.id]));
  });
  route("DELETE", "/api/assignments/:id", async ({ user, params }) => {
    const a = await loadAssignment(teacherOnly(user), Number(params.id));
    await db.run("DELETE FROM submissions WHERE assignment_id = ?", [a.id]);
    await db.run("DELETE FROM exam_starts WHERE assignment_id = ?", [a.id]);
    await db.run("DELETE FROM assignments WHERE id = ?", [a.id]);
    return { ok: true };
  });
  route("POST", "/api/assignments/:id/start", async ({ user, params }) => {
    const s = studentOnly(user);
    const a = await loadAssignment(s, Number(params.id));
    if (!a.exam_minutes) throw new HttpError(400, "This assignment is not an exam");
    if (!(await db.get("SELECT 1 AS x FROM exam_starts WHERE assignment_id = ? AND student_id = ?", [a.id, s.id]))) {
      await db.run("INSERT INTO exam_starts (assignment_id, student_id, started_at) VALUES (?, ?, ?)", [a.id, s.id, now()]);
    }
    return assignmentOut(a, { student: s });
  });
  route("POST", "/api/assignments/:id/submit", async ({ user, params, body }) => {
    const s = studentOnly(user);
    const a = await loadAssignment(s, Number(params.id));
    const code = str(body.code ?? "", MAX_CODE, "code", { trim: false });
    const exam = await examInfo(a, s.id);
    if (exam) {
      if (!exam.started_at) throw new HttpError(403, { code: "exam_not_started", message: "Start the exam first" });
      if (Date.now() > Date.parse(exam.ends_at) + 60_000) throw new HttpError(403, { code: "exam_over", message: "Time is up for this exam" });
    }
    // Only accepted submissions count towards the limit.
    if (!limiter.allow(`submit:${s.id}:${a.id}`, 1, 3)) throw new HttpError(429, { code: "rate_limited", message: "Please wait a moment" });
    const results = grade(a, body.outputs);
    const passed = results.filter((r) => r.passed).length;
    await db.run("INSERT INTO submissions (assignment_id, student_id, code, results_json, passed, total, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [a.id, s.id, code, JSON.stringify(results), passed, results.length, now()]);
    return { results, passed, total: results.length };
  });
  route("GET", "/api/student/assignments", async ({ user }) => {
    const s = studentOnly(user);
    const rows = await db.all("SELECT * FROM assignments WHERE class_id = ? ORDER BY created_at DESC, id DESC", [s.class_id]);
    const best = await db.all("SELECT assignment_id, MAX(passed) AS p, MAX(total) AS t FROM submissions WHERE student_id = ? GROUP BY assignment_id", [s.id]);
    const byId = new Map(best.map((b) => [b.assignment_id, b]));
    return Promise.all(
      rows.map(async (a) => {
        const out = await assignmentOut(a, { student: s });
        const b = byId.get(a.id);
        out.my_best = b ? { passed: Number(b.p), total: Number(b.t) } : null;
        out.my_status = !b ? "new" : Number(b.t) && Number(b.p) === Number(b.t) ? "passed" : "tried";
        return out;
      }),
    );
  });
  route("GET", "/api/assignments/:id/submissions", async ({ user, params }) => {
    const a = await loadAssignment(teacherOnly(user), Number(params.id));
    return { assignment: await assignmentOut(a), submissions: await latestSubmissions(a) };
  });
  route("GET", "/api/assignments/:id/export.csv", async ({ user, params }) => {
    const a = await loadAssignment(teacherOnly(user), Number(params.id));
    const esc = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
    const lines = [["student", "passed", "total", "attempts", "last_try"].join(",")];
    for (const r of await latestSubmissions(a)) lines.push([r.student_name, r.passed, r.total, r.attempts, r.submitted_at ?? ""].map(esc).join(","));
    return { __raw: lines.join("\r\n") + "\r\n", type: "text/csv; charset=utf-8", filename: `assignment-${a.id}.csv` };
  });

  // ---- shares
  route("POST", "/api/shares", async ({ body, ip }) => {
    if (!limiter.allow(`share:${ip}`, 60, 3600)) throw new HttpError(429, { code: "rate_limited", message: "Too many shares" });
    if (!LANGS.has(body.language)) throw new HttpError(422, "language must be python, c, cpp or java");
    const code = str(body.code ?? "", MAX_CODE, "code", { trim: false });
    const title = body.title ? str(body.title, 80, "title") || null : null;
    let slug = newSlug();
    for (let i = 0; i < 10 && (await db.get("SELECT id FROM shares WHERE slug = ?", [slug])); i++) slug = newSlug();
    await db.run("INSERT INTO shares (slug, language, title, code, created_at) VALUES (?, ?, ?, ?, ?)", [slug, body.language, title, code, now()]);
    return { slug };
  });
  route("GET", "/api/shares/:slug", async ({ params }) => {
    const sh = await db.get("SELECT * FROM shares WHERE slug = ?", [params.slug.slice(0, 16)]);
    if (!sh) throw new HttpError(404, "Not found");
    return { language: sh.language, code: sh.code, title: sh.title, created_at: sh.created_at };
  });

  // ---- progress
  route("GET", "/api/progress", async ({ user }) => JSON.parse(progressOwner(user).row.progress_json || "{}"));
  route("PUT", "/api/progress", async ({ user, body }) => {
    const { table, row: s } = progressOwner(user);
    const old = JSON.parse(s.progress_json || "{}");
    const stars = { ...(old.stars ?? {}) };
    for (const [k, v] of Object.entries(body.stars ?? {}).slice(0, 500)) stars[String(k).slice(0, 60)] = Math.max(Number(stars[k] ?? 0), Math.max(0, Math.min(2, Number(v) || 0)));
    const badges = { ...Object.fromEntries(Object.entries(body.badges ?? {}).slice(0, 100).map(([k, v]) => [String(k).slice(0, 40), String(v).slice(0, 40)])), ...(old.badges ?? {}) };
    const counters = {};
    for (const k of ["runs", "fixes"]) counters[k] = Math.max(Number(old.counters?.[k] ?? 0), Math.max(0, Number(body.counters?.[k] ?? 0) || 0));
    const done = { ...(old.done ?? {}) };
    for (const [k, v] of Object.entries(body.done ?? {}).slice(0, 1000)) {
      const key = String(k).slice(0, 60);
      done[key] = Math.max(Number(done[key] ?? 0), Math.max(0, Math.min(3, Number(v) || 0)));
    }
    // Avatar and welcome choice: the newer copy wins; only known values are kept.
    let profile = old.profile;
    const p = body.profile;
    if (p && typeof p === "object" && String(p.at ?? "") > String(old.profile?.at ?? "")) {
      profile = { at: String(p.at).slice(0, 32), welcomed: p.welcomed === true };
      if (AVATARS.includes(p.avatar)) profile.avatar = p.avatar;
      if (LANGS.has(p.goal) || p.goal === "blocks") profile.goal = p.goal;
    }
    await db.run(`UPDATE ${table} SET progress_json = ? WHERE id = ?`, [JSON.stringify({ stars, badges, counters, done, ...(profile ? { profile } : {}) }), s.id]);
    return { ok: true };
  });

  // ---- "My programs" kept on the server, so they follow the user to any computer
  const ownerOf = (u) => `${anyUser(u).role}:${u.id}`;
  const programOut = (p) => ({ id: p.client_id, language: p.language, name: p.name, code: p.code, updated_at: p.updated_at });
  route("GET", "/api/programs", async ({ user }) => (await db.all("SELECT * FROM programs WHERE owner = ? ORDER BY updated_at DESC", [ownerOf(user)])).map(programOut));
  route("PUT", "/api/programs/:id", async ({ user, params, body }) => {
    const owner = ownerOf(user);
    const id = params.id;
    if (!/^[\w-]{1,48}$/.test(id)) throw new HttpError(422, "id: not valid");
    const language = str(body.language ?? "", 12, "language");
    if (!LANGS.has(language)) throw new HttpError(422, "language: not supported");
    const name = str(body.name ?? "", 40, "name", { min: 1 });
    const code = str(body.code ?? "", MAX_CODE, "code", { trim: false });
    const old = await db.get("SELECT id FROM programs WHERE owner = ? AND client_id = ?", [owner, id]);
    if (old) {
      await db.run("UPDATE programs SET language = ?, name = ?, code = ?, updated_at = ? WHERE id = ?", [language, name, code, now(), old.id]);
    } else {
      const n = Number((await db.get("SELECT COUNT(*) AS n FROM programs WHERE owner = ? AND language = ?", [owner, language])).n);
      if (n >= MAX_PROGRAMS_PER_LANG) throw new HttpError(409, `You can keep ${MAX_PROGRAMS_PER_LANG} programs per language.`);
      await db.run("INSERT INTO programs (owner, client_id, language, name, code, updated_at) VALUES (?, ?, ?, ?, ?, ?)", [owner, id, language, name, code, now()]);
    }
    return programOut(await db.get("SELECT * FROM programs WHERE owner = ? AND client_id = ?", [owner, id]));
  });
  route("DELETE", "/api/programs/:id", async ({ user, params }) => {
    await db.run("DELETE FROM programs WHERE owner = ? AND client_id = ?", [ownerOf(user), params.id]);
    return { ok: true };
  });

  // ---- admin
  const adminOnly = (u) => {
    if (u?.role !== "teacher" || !Number(u.is_admin)) throw new HttpError(403, "Admins only");
    return u;
  };
  route("GET", "/api/admin/stats", async ({ user }) => {
    adminOnly(user);
    const count = async (t) => Number((await db.get(`SELECT COUNT(*) AS n FROM ${t}`)).n);
    const since = new Date(Date.now() - 7 * 86400_000).toISOString();
    return {
      totals: {
        teachers: await count("teachers"),
        classes: await count("classrooms"),
        students: await count("students"),
        assignments: await count("assignments"),
        submissions: await count("submissions"),
        shares: await count("shares"),
        learners: await count("learners"),
        programs: await count("programs"),
      },
      last_7_days: { submissions: Number((await db.get("SELECT COUNT(*) AS n FROM submissions WHERE created_at >= ?", [since])).n) },
      executor: { executor: "browser", database: db.kind },
      teacher_invite_code_set: !!(await inviteCode()),
    };
  });
  route("GET", "/api/admin/teachers", async ({ user }) => {
    adminOnly(user);
    return (await db.all("SELECT * FROM teachers ORDER BY created_at")).map(teacherOut);
  });
  route("POST", "/api/admin/teachers", async ({ user, body }) => {
    adminOnly(user);
    const name = str(body.name, 60, "name", { min: 1 });
    const email = str(body.email, 200, "email").toLowerCase();
    if (!EMAIL.test(email)) throw new HttpError(422, "email: not a valid email address");
    const password = str(body.password ?? "", 200, "password", { min: 8, trim: false });
    if (await db.get("SELECT id FROM teachers WHERE email = ?", [email])) throw new HttpError(409, "An account with this email already exists.");
    const r = await db.run("INSERT INTO teachers (name, email, password_hash, is_admin, created_at) VALUES (?, ?, ?, 0, ?)", [name, email, await hashSecret(password), now()]);
    return teacherOut(await db.get("SELECT * FROM teachers WHERE id = ?", [r.id]));
  });
  // A child who forgot their password asks a teacher; the admin sets a new one.
  route("PUT", "/api/admin/learners/password", async ({ user, body }) => {
    adminOnly(user);
    const username = str(body.username ?? "", 40, "username").toLowerCase();
    const password = str(body.password ?? "", 200, "password", { min: 6, trim: false });
    const l = await db.get("SELECT id FROM learners WHERE username = ?", [username]);
    if (!l) throw new HttpError(404, "No account with that username");
    await db.run("UPDATE learners SET password_hash = ? WHERE id = ?", [await hashSecret(password), l.id]);
    return { ok: true };
  });
  route("PUT", "/api/admin/invite-code", async ({ user, body }) => {
    adminOnly(user);
    const code = str(body.invite_code ?? "", 60, "invite_code");
    await db.run("DELETE FROM settings WHERE k = ?", ["invite_code"]);
    if (code) await db.run("INSERT INTO settings (k, v) VALUES (?, ?)", ["invite_code", code]);
    return { ok: true, enabled: !!code };
  });

  // ---------------------------------------------------------------- dispatcher
  async function readBody(req) {
    if (req.method === "GET" || req.method === "DELETE") return {};
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 512 * 1024) throw new HttpError(413, "Request too large");
      chunks.push(chunk);
    }
    if (!chunks.length) return {};
    try {
      const v = JSON.parse(Buffer.concat(chunks).toString("utf8"));
      return v && typeof v === "object" ? v : {};
    } catch {
      throw new HttpError(400, "Invalid JSON");
    }
  }

  /** Handles /api/*. Returns { status, headers, body }. */
  async function handle(req, ip) {
    const path = new URL(req.url, "http://x").pathname;
    try {
      const matched = routes.filter((r) => r.re.test(path));
      if (!matched.length) throw new HttpError(404, "Not found");
      const r = matched.find((m) => m.method === req.method);
      if (!r) throw new HttpError(405, "Method not allowed");
      const m = r.re.exec(path);
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      const body = await readBody(req);
      const user = await currentUser(req);
      const out = await r.handler({ req, params, body, user, ip });
      if (out && out.__raw !== undefined) {
        return { status: 200, headers: { "Content-Type": out.type, "Content-Disposition": `attachment; filename="${out.filename}"` }, body: out.__raw };
      }
      return { status: 200, headers: { "Content-Type": "application/json" }, body: JSON.stringify(out) };
    } catch (e) {
      if (e instanceof HttpError) return { status: e.status, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ detail: e.detail }) };
      if (/UNIQUE constraint|Duplicate entry/i.test(String(e?.message)) || e?.code === "ER_DUP_ENTRY") {
        return { status: 409, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ detail: "Already exists" }) };
      }
      console.error("API error", req.method, path, e);
      return { status: 500, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ detail: "Something went wrong on the server" }) };
    }
  }

  return { handle, db };
}
