// Database for classes and assignments.
//   KALAM_DATABASE_URL=mysql://user:password@host:3306/dbname   -> MySQL / MariaDB (Hostinger)
//   KALAM_DATABASE_URL=sqlite:/path/to/kalam.db                 -> SQLite (development, tests)
// Only portable SQL is used: "?" placeholders, ISO-8601 text timestamps.

const SCHEMA = [
  ["settings", "k VARCHAR(64) PRIMARY KEY, v TEXT NOT NULL"],
  [
    "teachers",
    "id %ID%, name VARCHAR(80) NOT NULL, email VARCHAR(200) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, is_admin INTEGER NOT NULL DEFAULT 0, created_at VARCHAR(32) NOT NULL",
  ],
  ["classrooms", "id %ID%, name VARCHAR(80) NOT NULL, code VARCHAR(12) NOT NULL UNIQUE, teacher_id INTEGER NOT NULL, created_at VARCHAR(32) NOT NULL"],
  [
    "students",
    "id %ID%, class_id INTEGER NOT NULL, name VARCHAR(40) NOT NULL, pin_hash VARCHAR(255) NOT NULL, progress_json %LONG% NOT NULL, created_at VARCHAR(32) NOT NULL, UNIQUE (class_id, name)",
  ],
  [
    "assignments",
    "id %ID%, class_id INTEGER NOT NULL, title VARCHAR(120) NOT NULL, instructions TEXT NOT NULL, language VARCHAR(10) NOT NULL, starter_code %LONG% NOT NULL, tests_json %LONG% NOT NULL, match_mode VARCHAR(10) NOT NULL, exam_minutes INTEGER, block_paste INTEGER NOT NULL DEFAULT 0, created_at VARCHAR(32) NOT NULL, updated_at VARCHAR(32) NOT NULL",
  ],
  [
    "submissions",
    "id %ID%, assignment_id INTEGER NOT NULL, student_id INTEGER NOT NULL, code %LONG% NOT NULL, results_json %LONG% NOT NULL, passed INTEGER NOT NULL, total INTEGER NOT NULL, created_at VARCHAR(32) NOT NULL",
  ],
  ["exam_starts", "assignment_id INTEGER NOT NULL, student_id INTEGER NOT NULL, started_at VARCHAR(32) NOT NULL, PRIMARY KEY (assignment_id, student_id)"],
  // Personal accounts: username + password only (no email, real name or age).
  ["learners", "id %ID%, username VARCHAR(20) NOT NULL UNIQUE, password_hash VARCHAR(255) NOT NULL, progress_json %LONG% NOT NULL, created_at VARCHAR(32) NOT NULL, last_login_at VARCHAR(32)"],
  // Named programs ("My programs") of any logged-in user; owner = "learner:5", "student:3"...
  [
    "programs",
    "id %ID%, owner VARCHAR(24) NOT NULL, client_id VARCHAR(48) NOT NULL, language VARCHAR(12) NOT NULL, name VARCHAR(40) NOT NULL, code %LONG% NOT NULL, updated_at VARCHAR(32) NOT NULL, UNIQUE (owner, client_id)",
  ],
  ["shares", "id %ID%, slug VARCHAR(16) NOT NULL UNIQUE, language VARCHAR(10) NOT NULL, title VARCHAR(80), code %LONG% NOT NULL, created_at VARCHAR(32) NOT NULL"],
];

const INDEXES = [
  ["idx_students_class", "students", "class_id"],
  ["idx_assign_class", "assignments", "class_id"],
  ["idx_sub_assign", "submissions", "assignment_id"],
  ["idx_sub_student", "submissions", "student_id"],
  ["idx_programs_owner", "programs", "owner"],
];

export async function openDatabase(url) {
  if (!url) return null;
  if (url.startsWith("mysql://") || url.startsWith("mariadb://")) return openMysql(url.replace(/^mariadb:/, "mysql:"));
  if (url.startsWith("sqlite:")) return openSqlite(url.slice("sqlite:".length));
  throw new Error("KALAM_DATABASE_URL must start with mysql:// or sqlite:");
}

async function openSqlite(file) {
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const api = {
    kind: "sqlite",
    async all(sql, params = []) {
      return db.prepare(sql).all(...params);
    },
    async get(sql, params = []) {
      return db.prepare(sql).get(...params) ?? null;
    },
    async run(sql, params = []) {
      const r = db.prepare(sql).run(...params);
      return { id: Number(r.lastInsertRowid), changes: Number(r.changes) };
    },
    async close() {
      db.close();
    },
  };
  for (const [name, cols] of SCHEMA) {
    db.exec(`CREATE TABLE IF NOT EXISTS ${name} (${cols.replace("%ID%", "INTEGER PRIMARY KEY AUTOINCREMENT").replace(/%LONG%/g, "TEXT")})`);
  }
  for (const [idx, table, col] of INDEXES) db.exec(`CREATE INDEX IF NOT EXISTS ${idx} ON ${table} (${col})`);
  return api;
}

async function openMysql(url) {
  const mysql = await import("mysql2/promise");
  const pool = mysql.createPool({ uri: url, connectionLimit: 5, charset: "utf8mb4", supportBigNumbers: true, dateStrings: true });
  const api = {
    kind: "mysql",
    async all(sql, params = []) {
      const [rows] = await pool.execute(sql, params);
      return rows;
    },
    async get(sql, params = []) {
      const [rows] = await pool.execute(sql, params);
      return rows[0] ?? null;
    },
    async run(sql, params = []) {
      const [r] = await pool.execute(sql, params);
      return { id: Number(r.insertId ?? 0), changes: Number(r.affectedRows ?? 0) };
    },
    async close() {
      await pool.end();
    },
  };
  for (const [name, cols] of SCHEMA) {
    await pool.query(
      `CREATE TABLE IF NOT EXISTS ${name} (${cols.replace("%ID%", "INTEGER PRIMARY KEY AUTO_INCREMENT").replace(/%LONG%/g, "MEDIUMTEXT")}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
    );
  }
  for (const [idx, table, col] of INDEXES) {
    const [found] = await pool.query("SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = ? AND index_name = ?", [table, idx]);
    if (!found.length) await pool.query(`CREATE INDEX ${idx} ON ${table} (${col})`);
  }
  return api;
}
