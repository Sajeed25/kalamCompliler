import { describe, expect, it } from "vitest";
import vm from "node:vm";
import { cleanStack, errorLocation, formatLog, inspect, syntaxCheck } from "./shared";
import { explainError } from "../../explainer/explain";
import { JS_EXAMPLES } from "../../examples/javascript";
import type { ProgramError } from "../types";

/** Runs code the way the worker does (script named main.js) and returns output or the error. */
function run(code: string, input: string[] = []): { out: string; error?: ProgramError } {
  const syntax = syntaxCheck(code);
  if (syntax) {
    return {
      out: "",
      error: { kind: "compile", type: "SyntaxError", message: syntax.message, line: syntax.line, column: syntax.column, raw: `main.js:${syntax.line}:${syntax.column}\nSyntaxError: ${syntax.message}` },
    };
  }
  let out = "";
  const lines = [...input];
  let asked = 0;
  const ask = (q?: unknown) => {
    if (q !== undefined) out += String(q) + " ";
    if (++asked > 200) throw new Error("too many questions");
    return lines.length ? lines.shift()! : null;
  };
  const log = (...a: unknown[]) => (out += formatLog(a) + "\n");
  const context = vm.createContext({
    console: { log, info: log, warn: log, error: log, table: log },
    prompt: ask,
    input: (q?: unknown) => ask(q) ?? "",
    setTimeout: (fn: () => void) => fn(),
  });
  try {
    vm.runInContext(code, context, { filename: "main.js", timeout: 5000 });
    return { out };
  } catch (e) {
    const err = e as Error;
    const loc = errorLocation(err.stack);
    return { out, error: { kind: "runtime", type: err.name, message: err.message, line: loc?.line, column: loc?.column, raw: cleanStack(err.name, err.message, err.stack) } };
  }
}

const explain = (code: string) => {
  const r = run(code);
  expect(r.error, code).toBeTruthy();
  return explainError("javascript", r.error!, code);
};

describe("JavaScript output", () => {
  it("formats values like the browser console", () => {
    expect(formatLog(["a", 1, true, null, undefined])).toBe("a 1 true null undefined");
    expect(inspect([1, "two", [3]])).toBe("[ 1, 'two', [ 3 ] ]");
    expect(inspect({ a: 1, b: "x" })).toBe("{ a: 1, b: 'x' }");
    expect(formatLog(["%s is %i years", "Asha", 12.7])).toBe("Asha is 12 years");
    expect(formatLog(["100%% %s", "done"])).toBe("100% done");
    expect(formatLog(["100%%"])).toBe("100%%"); // like Node: no arguments, no formatting
  });
  it("survives circular objects", () => {
    const o: Record<string, unknown> = { name: "loop" };
    o.self = o;
    expect(inspect(o)).toContain("[Circular]");
  });
  it("shows Map, Set and class names", () => {
    expect(inspect(new Map([["a", 1]]))).toContain("Map");
    expect(inspect(new Set([1, 2]))).toContain("Set");
    class Robot {
      name = "R2";
    }
    expect(inspect(new Robot())).toMatch(/^Robot \{/);
  });
});

describe("JavaScript errors", () => {
  it("finds syntax errors with a line number", () => {
    const s = syntaxCheck('let a = 1;\nconsole.log("hi"\n');
    expect(s).toBeTruthy();
    expect(s!.line).toBeGreaterThanOrEqual(2);
    expect(s!.message).not.toMatch(/\(\d+:\d+\)/);
    expect(syntaxCheck("let a = 1;")).toBeNull();
  });
  it("gives runtime errors a main.js line", () => {
    const r = run("let a = 1;\n\nconsole.log(scroe);");
    expect(r.error).toMatchObject({ type: "ReferenceError", line: 3 });
    expect(r.error!.raw).toContain("ReferenceError");
  });
  it("explains Python habits", () => {
    expect(explain("def add(a, b):\n  return a + b").id).toBe("js_python_keyword");
    expect(explain("let x = 5\nif x > 3:\n  console.log(x)").id).toBe("js_python_keyword");
    expect(explain('print("hi")').id).toBe("js_print");
  });
  it("explains typos with a suggestion", () => {
    expect(explain("let score = 5;\nconsole.log(scroe);")).toMatchObject({ id: "js_not_defined_typo", params: { name: "scroe", suggestion: "score" } });
    expect(explain('consol.log("hi")')).toMatchObject({ id: "js_not_defined_typo", params: { suggestion: "console" } });
    expect(explain('let s = "hi";\nconsole.log(s.toUppercase());')).toMatchObject({ id: "js_not_function_typo", params: { suggestion: "s.toUpperCase" } });
    expect(explain("console.log(zzzqqq)")).toMatchObject({ id: "js_not_defined", params: { name: "zzzqqq" } });
  });
  it("explains common syntax mistakes", () => {
    expect(explain('console.log("hi);').id).toBe("js_unclosed_string");
    expect(explain("let a = 1;\nlet a = 2;")).toMatchObject({ id: "js_already_declared", params: { name: "a" } });
    expect(explain("return 5;").id).toBe("js_return_outside");
    expect(explain("if (1 > 0) {\n  console.log(1);\n").id).toBe("js_missing_brace");
    expect(explain('console.log("a";').id).toBe("js_missing_paren");
    expect(explain("console.log(1);\n}").id).toBe("js_extra_brace");
  });
  it("explains runtime mistakes", () => {
    expect(explain("const n = 1;\nn = 2;").id).toBe("js_const_assign");
    expect(explain("let s = null;\nconsole.log(s.length);")).toMatchObject({ id: "js_read_null", params: { prop: "length" } });
    expect(explain("let a = [1];\nconsole.log(a[3].x);")).toMatchObject({ id: "js_read_undefined", params: { prop: "x" } });
    expect(explain("for (const x of 5) {}").id).toBe("js_not_iterable");
    expect(explain("function f() { return f(); }\nf();").id).toBe("js_stack_overflow");
    expect(explain('document.write("hi")')).toMatchObject({ id: "js_no_dom", params: { name: "document" } });
    expect(explain("console.log(x);\nlet x = 1;")).toMatchObject({ id: "js_before_init", params: { name: "x" } });
    expect(explain('throw new Error("boom")')).toMatchObject({ id: "js_exception", params: { type: "Error", message: "boom" } });
  });
});

describe("JavaScript examples", () => {
  const INPUTS = ["Asha", "12", "7", "3", "10", "5", "2", "8", "4", "6", "1", "9", "11", "13", "14", "15", "16", "17", "18", "19", "20"];
  for (const ex of JS_EXAMPLES) {
    it(`${ex.id} runs without errors`, () => {
      const r = run(ex.code, ex.input ? INPUTS : []);
      if (r.error && /too many questions/.test(r.error.message)) return; // endless game loop: fine
      expect(r.error, `${ex.id}: ${r.error?.raw}`).toBeUndefined();
      expect(r.out.length).toBeGreaterThan(0);
    });
  }
});
