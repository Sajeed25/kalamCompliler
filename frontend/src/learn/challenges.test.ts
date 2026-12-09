import { describe, expect, it } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CHALLENGES, SHOWN_TESTS } from "./challenges";
import { QUIZ_CHAPTERS } from "./quizzes";
import { ROBOT_LEVELS, robotPrelude, MARK, startOf, goalOf, applyAction, codeLines, type RobotAction } from "./robot";
import { normalizeOutput } from "../lib/outputCompare";

function has(cmd: string): boolean {
  return spawnSync(cmd, ["--version"]).status === 0;
}
const PY = has("python3");
const GCC = has("gcc");
const GPP = has("g++");
const JAVA = spawnSync("java", ["-version"]).status === 0;
const NODE = has("node");
const dir = mkdtempSync(join(tmpdir(), "kalam-learn-"));

function runPython(code: string, input = ""): { out: string; ok: boolean } {
  const r = spawnSync("python3", ["-I", "-c", code], { input, encoding: "utf8", timeout: 10_000 });
  return { out: r.stdout, ok: r.status === 0 };
}

function compile(lang: "c" | "cpp", code: string, name: string): string {
  const src = join(dir, `${name}.${lang}`);
  const exe = join(dir, name);
  writeFileSync(src, code);
  execFileSync(lang === "c" ? "gcc" : "g++", [src, "-o", exe]);
  return exe;
}

/** Java 11+ runs a single source file directly: java Main.java */
function javaSource(code: string, name: string): string {
  const d = mkdtempSync(join(dir, `${name}-`));
  const src = join(d, "Main.java");
  writeFileSync(src, code);
  return src;
}

/** JavaScript the way Kalam runs it: prompt() reads one line of input (here in Node). */
function runJs(code: string, input: string): string {
  const prelude = `const __lines = ${JSON.stringify(input.split("\n"))};
globalThis.prompt = (q) => { if (q) process.stdout.write(String(q) + " "); return __lines.length ? __lines.shift() : null; };
`;
  return spawnSync("node", ["-e", prelude + code], { encoding: "utf8", timeout: 10_000 }).stdout;
}

describe("challenges", () => {
  it("have unique ids, enough tests and texts", () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length);
    for (const c of CHALLENGES) {
      expect(c.tests.length, c.id).toBeGreaterThan(SHOWN_TESTS);
      for (const k of ["te", "hi", "ur"] as const) {
        expect(c.title[k], `${c.id} title ${k}`).toBeTruthy();
        expect(c.task[k], `${c.id} task ${k}`).toBeTruthy();
        expect(c.hint[k], `${c.id} hint ${k}`).toBeTruthy();
      }
    }
  });

  for (const c of CHALLENGES) {
    const can = c.lang === "python" ? PY : c.lang === "c" ? GCC : c.lang === "java" ? JAVA : c.lang === "javascript" ? NODE : GPP;
    it.skipIf(!can)(`solution passes every test: ${c.id}`, () => {
      const exe = c.lang === "python" || c.lang === "javascript" ? null : c.lang === "java" ? javaSource(c.solution, c.id) : compile(c.lang, c.solution, c.id);
      for (const t of c.tests) {
        const out = c.lang === "javascript"
          ? runJs(c.solution, t.input)
          : exe
          ? c.lang === "java"
            ? spawnSync("java", [exe], { input: t.input + "\n", encoding: "utf8", timeout: 20_000 }).stdout
            : spawnSync(exe, [], { input: t.input + "\n", encoding: "utf8", timeout: 10_000 }).stdout
          : runPython('import builtins\n_i = builtins.input\nbuiltins.input = lambda p="": _i()\n' + c.solution, t.input + "\n").out;
        expect(normalizeOutput(out), `${c.id} input ${JSON.stringify(t.input)}`).toBe(normalizeOutput(t.expected));
      }
    });
    it.skipIf(!can)(`starter does not already pass: ${c.id}`, () => {
      if (c.lang !== "python") return;
      const t = c.tests[0];
      const out = runPython('import builtins\n_i = builtins.input\nbuiltins.input = lambda p="": _i()\n' + c.starter, t.input + "\n").out;
      expect(normalizeOutput(out)).not.toBe(normalizeOutput(t.expected));
    });
  }
});

describe("quizzes", () => {
  const all = QUIZ_CHAPTERS.flatMap((c) => c.questions);
  it("have unique ids, 4 different options and texts", () => {
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    for (const q of all) {
      expect(q.options.length).toBe(4);
      expect(new Set(q.options).size, q.id).toBe(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      for (const k of ["te", "hi", "ur"] as const) expect(q.explain[k], `${q.id} ${k}`).toBeTruthy();
    }
  });
  for (const q of all) {
    it.skipIf(!PY)(`right answer is what Python prints: ${q.id}`, () => {
      const r = runPython(q.code);
      expect(normalizeOutput(r.out)).toBe(normalizeOutput(q.options[q.answer]));
    });
  }
});

describe("robot levels", () => {
  it("every level has one robot and one goal, closed by walls", () => {
    for (const l of ROBOT_LEVELS) {
      startOf(l);
      goalOf(l);
      const w = l.grid[0].length;
      for (const row of l.grid) expect(row.length, `level ${l.id}`).toBe(w);
      expect(l.grid[0]).toMatch(/^#+$/);
      expect(l.grid[l.grid.length - 1]).toMatch(/^#+$/);
      for (const row of l.grid) expect(row[0] + row[w - 1]).toBe("##");
    }
  });
  for (const l of ROBOT_LEVELS) {
    it.skipIf(!PY)(`solution reaches the goal with 3 stars: level ${l.id}`, () => {
      const r = runPython(robotPrelude(l) + l.solution);
      expect(r.ok).toBe(true);
      const actions = r.out
        .split("\n")
        .filter((x) => x.startsWith(MARK))
        .map((x) => x.slice(1) as RobotAction);
      let s = startOf(l);
      for (const a of actions) s = applyAction(s, a);
      expect({ r: s.r, c: s.c }).toEqual(goalOf(l));
      expect(codeLines(l.solution)).toBeLessThanOrEqual(l.best);
    });
    it.skipIf(!PY)(`starter does not solve it: level ${l.id}`, () => {
      const r = runPython(robotPrelude(l) + l.starter);
      let s = startOf(l);
      for (const x of r.out.split("\n").filter((x) => x.startsWith(MARK))) s = applyAction(s, x.slice(1) as RobotAction);
      expect(r.ok && s.r === goalOf(l).r && s.c === goalOf(l).c).toBe(false);
    });
  }
  it.skipIf(!PY)("bumping into a wall stops the program with RobotCrash", () => {
    const r = spawnSync("python3", ["-I", "-c", robotPrelude(ROBOT_LEVELS[0]) + "turn_left()\nmove()\n"], { encoding: "utf8" });
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("RobotCrash");
    expect(r.stderr).toContain('line 3'); // student line 2 (+1 prelude line)
    expect(r.stdout).toContain(MARK + "crash");
  });
});
