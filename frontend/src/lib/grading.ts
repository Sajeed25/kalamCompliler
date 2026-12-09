import { getRunner } from "../runners";
import type { LangId } from "../languages";
import type { RunEvent } from "../runners/types";

export interface TestCaseInput {
  input: string;
}
export interface TestOutput {
  index: number;
  actual: string;
  problem?: "timeout" | "error" | "output-limit" | "compile";
}

const TEST_TIMEOUT_MS = 10_000;
const MAX_OUTPUT = 64 * 1024;
/** Python: don't print input() prompts while checking, so only real answers are compared. */
const QUIET_PROMPTS = 'import builtins as _kalam_b\n_kalam_in = _kalam_b.input\n_kalam_b.input = lambda prompt="": _kalam_in()\n';

/**
 * Runs a program once per test input, in this browser, and returns what it printed.
 * Used where the server can't run programs (e.g. Hostinger web apps): the server then
 * compares these outputs with the teacher's expected outputs.
 */
export async function runTests(lang: LangId, code: string, tests: TestCaseInput[], onProgress?: (done: number, total: number) => void): Promise<TestOutput[]> {
  const runner = getRunner(lang);
  const program = lang === "python" ? QUIET_PROMPTS + code : code;
  const outputs: TestOutput[] = [];
  for (let i = 0; i < tests.length; i++) {
    onProgress?.(i, tests.length);
    const lines = tests[i].input.replace(/\r\n?/g, "\n").split("\n");
    if (lines.length && lines[lines.length - 1] === "") lines.pop();
    let out = "";
    let tooMuch = false;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      runner.stop();
    }, TEST_TIMEOUT_MS);
    const result = await runner.run(program, (e: RunEvent) => {
      if (e.type === "stdout") {
        out += e.text;
        if (out.length > MAX_OUTPUT && !tooMuch) {
          tooMuch = true;
          runner.stop();
        }
      } else if (e.type === "input-request") {
        runner.sendInput(lines.length ? lines.shift()! : "");
      }
    });
    window.clearTimeout(timer);
    let problem: TestOutput["problem"];
    if (tooMuch) problem = "output-limit";
    else if (timedOut || result.error?.kind === "timeout") problem = "timeout";
    else if (result.error?.kind === "compile") problem = "compile";
    else if (!result.ok) problem = "error";
    outputs.push({ index: i, actual: out.slice(0, MAX_OUTPUT), ...(problem ? { problem } : {}) });
    if (problem === "compile") {
      // Same compile error for every test: no need to run the rest.
      for (let j = i + 1; j < tests.length; j++) outputs.push({ index: j, actual: "", problem: "compile" });
      break;
    }
  }
  onProgress?.(tests.length, tests.length);
  return outputs;
}

/** Same rules as the server: ignore \r, spaces at line ends and blank lines at the end. */
export function normalizeOutput(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+$/, ""));
  while (lines.length && !lines[lines.length - 1]) lines.pop();
  return lines.join("\n");
}

export function outputMatches(actual: string, expected: string, mode: "exact" | "contains"): boolean {
  const a = normalizeOutput(actual);
  const e = normalizeOutput(expected);
  return mode === "contains" ? a.includes(e) : a === e;
}
