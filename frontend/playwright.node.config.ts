import { defineConfig, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Classroom features on the Node.js server (as on Hostinger web apps), with a throwaway
// SQLite database. Run: npm run e2e:node   (set KALAM_TEST_DATABASE_URL=mysql://... to use MySQL)
const dataDir = mkdtempSync(join(tmpdir(), "kalam-node-e2e-"));

export default defineConfig({
  testDir: "./e2e-node",
  timeout: 180_000,
  expect: { timeout: 60_000 },
  workers: 1,
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1366, height: 768 },
    baseURL: "http://localhost:4800",
    trace: "off",
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM, args: ["--headless", "--no-sandbox"] } : {},
  },
  webServer: {
    command: "node server.mjs",
    port: 4800,
    reuseExistingServer: false,
    env: { PORT: "4800", NODE_NO_WARNINGS: "1", KALAM_DATABASE_URL: process.env.KALAM_TEST_DATABASE_URL ?? `sqlite:${join(dataDir, "e2e.db")}` },
  },
});
