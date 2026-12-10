// The site must still serve the app and explain itself when no database is set
// (what happens on a fresh Hostinger deploy before KALAM_DATABASE_URL works).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const PORT = 4900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
let server;

before(async () => {
  const env = { ...process.env, PORT: String(PORT), NODE_NO_WARNINGS: "1" };
  delete env.KALAM_DATABASE_URL;
  server = spawn(process.execPath, ["server.mjs"], { cwd: new URL("..", import.meta.url).pathname, env, stdio: "ignore" });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("server did not start");
});
after(() => server?.kill());

test("health says the server runs and no database is configured", async () => {
  const r = await fetch(`${BASE}/api/health`);
  assert.equal(r.status, 200);
  const body = await r.json();
  assert.equal(body.server, "kalam-node");
  assert.equal(body.database, "not_configured");
});

test("config reports accounts off", async () => {
  const r = await fetch(`${BASE}/api/config`);
  if (r.status === 200) assert.notEqual((await r.json()).accounts_enabled, true);
  else assert.equal(r.status, 404);
});
