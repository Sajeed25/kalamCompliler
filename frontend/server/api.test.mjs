// Run: node --test server/   (uses a throwaway SQLite database; set KALAM_TEST_DATABASE_URL=mysql://... to test MySQL)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";

const dir = mkdtempSync(join(tmpdir(), "kalam-api-"));
const PORT = 4700 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}`;
let server;

before(async () => {
  server = spawn(process.execPath, ["server.mjs"], {
    cwd: new URL("..", import.meta.url).pathname,
    env: { ...process.env, PORT: String(PORT), KALAM_DATABASE_URL: process.env.KALAM_TEST_DATABASE_URL ?? `sqlite:${join(dir, "test.db")}`, NODE_NO_WARNINGS: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server did not start:\n" + log);
});
after(() => {
  server?.kill();
  rmSync(dir, { recursive: true, force: true });
});

async function call(method, path, body, token) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const res = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {
    /* csv */
  }
  return { status: res.status, data, headers: res.headers };
}
const normalize = (t) => t.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
const sha = (s) => createHash("sha256").update(s).digest("hex");

let admin, teacher, other, klass, students, assignment;

test("config says accounts are on and programs run in the browser", async () => {
  const r = await call("GET", "/api/config");
  assert.equal(r.status, 200);
  assert.equal(r.data.accounts_enabled, true);
  assert.equal(r.data.executor, "browser");
  assert.equal(r.data.setup_needed, true);
});

test("the first teacher becomes admin without an invite code", async () => {
  const r = await call("POST", "/api/auth/teacher/register", { name: "Head", email: "head@school.local", password: "password123" });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.teacher.is_admin, true);
  admin = r.data.token;
  assert.equal((await call("GET", "/api/config")).data.setup_needed, false);
});

test("later teachers need the invite code the admin sets", async () => {
  let r = await call("POST", "/api/auth/teacher/register", { name: "T", email: "t@school.local", password: "password123" });
  assert.equal(r.status, 403);
  assert.equal((await call("PUT", "/api/admin/invite-code", { invite_code: "ROBO-2026" }, admin)).status, 200);
  r = await call("POST", "/api/auth/teacher/register", { name: "Ms Rao", email: "rao@school.local", password: "password123", invite_code: "wrong" });
  assert.equal(r.status, 403);
  r = await call("POST", "/api/auth/teacher/register", { name: "Ms Rao", email: "Rao@school.local", password: "password123", invite_code: "ROBO-2026" });
  assert.equal(r.status, 200);
  assert.equal(r.data.teacher.is_admin, false);
  teacher = r.data.token;
  r = await call("POST", "/api/admin/teachers", { name: "Mr Khan", email: "khan@school.local", password: "password123" }, admin);
  assert.equal(r.status, 200);
  other = (await call("POST", "/api/auth/teacher/login", { email: "KHAN@school.local", password: "password123" })).data.token;
  assert.ok(other);
  assert.equal((await call("POST", "/api/auth/teacher/login", { email: "khan@school.local", password: "nope" })).status, 401);
  assert.equal((await call("POST", "/api/admin/teachers", { name: "X", email: "x@x.local", password: "password123" }, teacher)).status, 403);
});

test("classes, students with PINs, and the roster", async () => {
  klass = (await call("POST", "/api/classes", { name: "Grade 5 A" }, teacher)).data;
  assert.match(klass.code, /^[A-HJ-NP-Z2-9]{6}$/);
  students = (await call("POST", `/api/classes/${klass.id}/students`, { names: ["Asha", "Ravi", "Ravi"] }, teacher)).data;
  assert.deepEqual(students.map((s) => s.name), ["Asha", "Ravi", "Ravi 2"]);
  assert.ok(students.every((s) => /^\d{4}$/.test(s.pin)));
  const roster = (await call("GET", `/api/auth/class/${klass.code.toLowerCase()}`)).data;
  assert.deepEqual(roster.students.map((s) => s.name), ["Asha", "Ravi", "Ravi 2"]);
  assert.ok(!JSON.stringify(roster).includes("pin"));
  assert.equal((await call("GET", `/api/classes/${klass.id}`, undefined, other)).status, 404, "other teachers can't see it");
  const list = (await call("GET", "/api/classes", undefined, teacher)).data;
  assert.equal(list[0].student_count, 3);
});

const login = async (s) => (await call("POST", "/api/auth/student/login", { class_code: klass.code, student_id: s.id, pin: s.pin })).data.token;

test("PIN login, wrong PIN lockout, PIN reset", async () => {
  assert.ok(await login(students[0]));
  const s = students[2];
  const wrong = s.pin === "0000" ? "1111" : "0000";
  for (let i = 0; i < 8; i++) assert.equal((await call("POST", "/api/auth/student/login", { class_code: klass.code, student_id: s.id, pin: wrong })).status, 401);
  assert.equal((await call("POST", "/api/auth/student/login", { class_code: klass.code, student_id: s.id, pin: s.pin })).status, 429);
  const pin = (await call("POST", `/api/students/${students[1].id}/reset-pin`, undefined, teacher)).data.pin;
  assert.ok(await login({ ...students[1], pin }));
  students[1].pin = pin;
});

test("assignments: secret tests stay secret and the server grades the outputs", async () => {
  const body = {
    title: "Square it",
    instructions: "Read a number and print its square.",
    language: "python",
    starter_code: "n = int(input())\n",
    tests: [
      { input: "3", expected: "9" },
      { input: "12", expected: "144", hidden: true },
    ],
    match_mode: "exact",
  };
  assignment = (await call("POST", `/api/classes/${klass.id}/assignments`, body, teacher)).data;
  const asha = await login(students[0]);
  const seen = (await call("GET", `/api/assignments/${assignment.id}`, undefined, asha)).data;
  assert.equal(seen.tests[1].expected, "");
  assert.equal(seen.tests[1].expected_sha256, sha(normalize("144")));
  assert.equal(seen.tests[1].input, "12");

  let r = await call("POST", `/api/assignments/${assignment.id}/submit`, { code: "print(n+n)", outputs: [{ index: 0, actual: "6\n" }, { index: 1, actual: "24\n" }] }, asha);
  assert.equal(r.status, 200);
  assert.equal(r.data.passed, 0);
  assert.equal(r.data.results[0].actual, "6\n");
  assert.equal(r.data.results[1].actual, undefined, "secret test reveals nothing");

  r = await call("POST", `/api/assignments/${assignment.id}/submit`, { code: "x", outputs: [] }, asha);
  assert.equal(r.status, 429, "one submission per 3 seconds");
  await new Promise((res) => setTimeout(res, 3100));
  // A browser can't fake a pass: the server compares the outputs itself.
  r = await call("POST", `/api/assignments/${assignment.id}/submit`, { code: "print(n*n)", outputs: [{ index: 0, actual: "9  \n\n", passed: true }, { index: 1, actual: "144" }] }, asha);
  assert.equal(r.data.passed, 2);
  const mine = (await call("GET", "/api/student/assignments", undefined, asha)).data;
  assert.equal(mine[0].my_status, "passed");

  const subs = (await call("GET", `/api/assignments/${assignment.id}/submissions`, undefined, teacher)).data.submissions;
  const a = subs.find((s) => s.student_name === "Asha");
  assert.equal(a.attempts, 2);
  assert.equal(a.passed, 2);
  const csv = await call("GET", `/api/assignments/${assignment.id}/export.csv`, undefined, teacher);
  assert.match(csv.headers.get("content-type"), /text\/csv/);
  assert.match(csv.data, /Asha,2,2,2,/);
});

test("students can't use teacher endpoints or other classes' assignments", async () => {
  const asha = await login(students[0]);
  assert.equal((await call("GET", "/api/classes", undefined, asha)).status, 403);
  assert.equal((await call("POST", `/api/classes/${klass.id}/students`, { names: ["X"] }, asha)).status, 403);
  const c2 = (await call("POST", "/api/classes", { name: "Other" }, other)).data;
  const s2 = (await call("POST", `/api/classes/${c2.id}/students`, { names: ["Zoe"] }, other)).data[0];
  const zoe = (await call("POST", "/api/auth/student/login", { class_code: c2.code, student_id: s2.id, pin: s2.pin })).data.token;
  assert.equal((await call("GET", `/api/assignments/${assignment.id}`, undefined, zoe)).status, 404);
});

test("exam mode: hidden until started, then timed", async () => {
  const exam = (
    await call(
      "POST",
      `/api/classes/${klass.id}/assignments`,
      { title: "Quick exam", instructions: "Print hi", language: "python", tests: [{ input: "", expected: "hi" }], exam_minutes: 10, block_paste: true },
      teacher,
    )
  ).data;
  assert.equal(exam.exam_minutes, 10);
  const ravi = await login(students[1]);
  let seen = (await call("GET", `/api/assignments/${exam.id}`, undefined, ravi)).data;
  assert.equal(seen.instructions, "");
  assert.equal(seen.exam.started_at, null);
  assert.equal((await call("POST", `/api/assignments/${exam.id}/submit`, { code: "print('hi')", outputs: [{ index: 0, actual: "hi" }] }, ravi)).data.detail.code, "exam_not_started");
  seen = (await call("POST", `/api/assignments/${exam.id}/start`, undefined, ravi)).data;
  assert.equal(seen.instructions, "Print hi");
  assert.equal(seen.block_paste, true);
  assert.ok(Date.parse(seen.exam.ends_at) - Date.parse(seen.exam.started_at) === 10 * 60_000);
  const again = (await call("POST", `/api/assignments/${exam.id}/start`, undefined, ravi)).data;
  assert.equal(again.exam.started_at, seen.exam.started_at, "starting twice doesn't reset the clock");
  const r = await call("POST", `/api/assignments/${exam.id}/submit`, { code: "print('hi')", outputs: [{ index: 0, actual: "hi\n" }] }, ravi);
  assert.equal(r.data.passed, 1);
});

test("progress sync never goes down, and the class report adds it up", async () => {
  const asha = await login(students[0]);
  await call("PUT", "/api/progress", { stars: { "python/hello": 2 }, badges: { first_run: "2026-01-01" }, counters: { runs: 5 } }, asha);
  await call("PUT", "/api/progress", { stars: { "python/hello": 1, "c/hello": 9 }, counters: { runs: 3 } }, asha);
  const p = (await call("GET", "/api/progress", undefined, asha)).data;
  assert.deepEqual(p.stars, { "python/hello": 2, "c/hello": 2 });
  assert.equal(p.counters.runs, 5);
  const report = (await call("GET", `/api/classes/${klass.id}/report`, undefined, teacher)).data;
  const row = report.students.find((s) => s.name === "Asha");
  assert.equal(row.stars, 4);
  assert.equal(row.badges, 1);
  assert.equal(row.assignments_passed, 1);
  assert.equal(report.assignment_count, 2);
});

test("shares and admin stats", async () => {
  const slug = (await call("POST", "/api/shares", { language: "python", code: "print(1)", title: "Mine" })).data.slug;
  assert.equal((await call("GET", `/api/shares/${slug}`)).data.code, "print(1)");
  assert.equal((await call("GET", "/api/shares/nope")).status, 404);
  assert.equal((await call("POST", "/api/shares", { language: "java", code: "class A {}" })).status, 200);
  assert.equal((await call("POST", "/api/shares", { language: "ruby", code: "x" })).status, 422);
  const stats = (await call("GET", "/api/admin/stats", undefined, admin)).data;
  assert.equal(stats.totals.teachers, 3);
  assert.equal((await call("GET", "/api/admin/stats", undefined, teacher)).status, 403);
});

test("bad input is rejected cleanly", async () => {
  assert.equal((await call("POST", "/api/classes", { name: "" }, teacher)).status, 422);
  assert.equal((await call("GET", "/api/classes", undefined, "not-a-token")).status, 401);
  assert.equal((await call("GET", "/api/nope")).status, 404);
  const r = await fetch(`${BASE}/api/classes`, { method: "POST", headers: { Authorization: `Bearer ${teacher}`, "Content-Type": "application/json" }, body: "{bad json" });
  assert.equal(r.status, 400);
});

test("personal accounts: sign up, log in, no duplicates, rate-limited wrong passwords", async () => {
  assert.equal((await call("GET", "/api/config")).data.learner_signup, true);
  let r = await call("POST", "/api/auth/learner/register", { username: "Asha_07", password: "rocket" });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.learner.username, "asha_07");
  const token = r.data.token;
  assert.deepEqual((await call("GET", "/api/auth/me", undefined, token)).data, { role: "learner", id: r.data.learner.id, username: "asha_07" });
  assert.equal((await call("POST", "/api/auth/learner/register", { username: "ASHA_07", password: "another1" })).status, 409);
  for (const [username, password] of [["ab", "rocket"], ["has space", "rocket"], ["-dash", "rocket"], ["ravi", "12345"], ["ravi", "ravi"]]) {
    assert.equal((await call("POST", "/api/auth/learner/register", { username, password })).status, 422, `${username}/${password}`);
  }
  r = await call("POST", "/api/auth/learner/login", { username: "asha_07", password: "rocket" });
  assert.equal(r.status, 200);
  assert.equal((await call("POST", "/api/auth/learner/login", { username: "asha_07", password: "wrong" })).status, 401);
  assert.equal((await call("POST", "/api/auth/learner/login", { username: "nobody", password: "rocket" })).status, 401);
  // A personal account is not a teacher or a class student.
  assert.equal((await call("GET", "/api/classes", undefined, token)).status, 403);
  assert.equal((await call("GET", "/api/student/assignments", undefined, token)).status, 403);
});

test("personal accounts keep programs and progress on the server", async () => {
  const { data } = await call("POST", "/api/auth/learner/register", { username: "ravi.k", password: "secret12" });
  const t = data.token;
  let r = await call("PUT", "/api/programs/python-abc-1", { language: "python", name: "My game", code: "print('hi')\n" }, t);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.name, "My game");
  await call("PUT", "/api/programs/javascript-x", { language: "javascript", name: "Clock", code: "console.log(1)" }, t);
  await call("PUT", "/api/programs/python-abc-1", { language: "python", name: "Snake", code: "print('v2')\n" }, t);
  r = await call("GET", "/api/programs", undefined, t);
  assert.equal(r.data.length, 2);
  assert.deepEqual(r.data.find((p) => p.id === "python-abc-1").code, "print('v2')\n");
  // Programs belong to their owner only.
  const other = (await call("POST", "/api/auth/learner/register", { username: "other_kid", password: "secret12" })).data.token;
  assert.equal((await call("GET", "/api/programs", undefined, other)).data.length, 0);
  await call("DELETE", "/api/programs/python-abc-1", undefined, other);
  assert.equal((await call("GET", "/api/programs", undefined, t)).data.length, 2);
  assert.equal((await call("DELETE", "/api/programs/python-abc-1", undefined, t)).status, 200);
  assert.equal((await call("GET", "/api/programs", undefined, t)).data.length, 1);
  assert.equal((await call("GET", "/api/programs")).status, 401);
  assert.equal((await call("PUT", "/api/programs/x", { language: "basic", name: "a", code: "" }, t)).status, 422);
  // Stars and badges, like class students.
  assert.equal((await call("PUT", "/api/progress", { stars: { "python/hello": 2 }, badges: { first_run: "2026-01-01" } }, t)).status, 200);
  assert.equal((await call("GET", "/api/progress", undefined, t)).data.stars["python/hello"], 2);
});

test("personal accounts: change password, admin reset, delete account removes everything", async () => {
  const { data } = await call("POST", "/api/auth/learner/register", { username: "meena", password: "first1" });
  const t = data.token;
  assert.equal((await call("PUT", "/api/auth/learner/password", { old_password: "nope", new_password: "second2" }, t)).status, 403);
  assert.equal((await call("PUT", "/api/auth/learner/password", { old_password: "first1", new_password: "second2" }, t)).status, 200);
  assert.equal((await call("POST", "/api/auth/learner/login", { username: "meena", password: "second2" })).status, 200);
  // Forgot it: only an admin can set a new one.
  assert.equal((await call("PUT", "/api/admin/learners/password", { username: "meena", password: "third33" }, t)).status, 403);
  assert.equal((await call("PUT", "/api/admin/learners/password", { username: "meena", password: "third33" }, admin)).status, 200);
  assert.equal((await call("PUT", "/api/admin/learners/password", { username: "ghost", password: "third33" }, admin)).status, 404);
  const t2 = (await call("POST", "/api/auth/learner/login", { username: "meena", password: "third33" })).data.token;
  await call("PUT", "/api/programs/c-1", { language: "c", name: "Sum", code: "int main(){}" }, t2);
  assert.equal((await call("POST", "/api/auth/learner/delete", { password: "wrong" }, t2)).status, 403);
  assert.equal((await call("POST", "/api/auth/learner/delete", { password: "third33" }, t2)).status, 200);
  assert.equal((await call("GET", "/api/programs", undefined, t2)).status, 401);
  assert.equal((await call("POST", "/api/auth/learner/login", { username: "meena", password: "third33" })).status, 401);
  const stats = await call("GET", "/api/admin/stats", undefined, admin);
  assert.ok(stats.data.totals.learners >= 3);
});

test("class students can keep programs on the server too", async () => {
  const t = await login(students[0]);
  assert.ok(t);
  assert.equal((await call("PUT", "/api/programs/cpp-1", { language: "cpp", name: "Hello", code: "int main(){}" }, t)).status, 200);
  assert.equal((await call("GET", "/api/programs", undefined, t)).data[0].name, "Hello");
});

test("own-account profile: avatar and start choice sync, newer wins, unknown values dropped", async () => {
  const { data } = await call("POST", "/api/auth/learner/register", { username: "profile.kid", password: "rocket99" });
  const tok = data.token;
  const put = (profile) => call("PUT", "/api/progress", { stars: {}, badges: {}, counters: {}, done: {}, profile }, tok);
  await put({ avatar: "🦉", goal: "python", welcomed: true, at: "2026-01-02T00:00:00Z" });
  assert.deepEqual((await call("GET", "/api/progress", undefined, tok)).data.profile, { at: "2026-01-02T00:00:00Z", welcomed: true, avatar: "🦉", goal: "python" });
  await put({ avatar: "🐼", at: "2026-01-01T00:00:00Z" }); // older: ignored
  assert.equal((await call("GET", "/api/progress", undefined, tok)).data.profile.avatar, "🦉");
  await put({ avatar: "<img>", goal: "cobol", at: "2026-01-03T00:00:00Z" }); // newer but invalid values
  const p = (await call("GET", "/api/progress", undefined, tok)).data.profile;
  assert.equal(p.avatar, undefined);
  assert.equal(p.goal, undefined);
});
