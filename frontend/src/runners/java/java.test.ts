// Compiles and runs every Java example with the real in-browser compiler (javac + TeaVM),
// here in Node, and checks the helpers and error explanations against real javac output.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { JAVA_EXAMPLES } from "../../examples/java";
import { explainError } from "../../explainer/explain";
import { compileError } from "../javaRunner";
import type { ProgramError } from "../types";
import {
  EXCEPTION_MARKER,
  EXIT_MARKER,
  EXIT_SOURCE,
  SCANNER_SOURCE,
  codeOnly,
  declaredClasses,
  parseStackTrace,
  pickMainClass,
  prepareSource,
  runnerSource,
  unmangle,
  type JavaDiag,
} from "./shared";

const DIST = join(dirname(createRequire(import.meta.url).resolve("@live-codes/java-wasm/package.json")), "dist/teavm/");

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
let load: Any;
let compiler: Any;
let diags: JavaDiag[] = [];

beforeAll(async () => {
  load = (await import(/* @vite-ignore */ pathToFileURL(DIST + "compiler.wasm-runtime.js").href)).load;
  compiler = (await load(DIST + "compiler.wasm")).exports.createCompiler();
  compiler.setSdk(new Int8Array(readFileSync(DIST + "compile-classlib-teavm.bin")));
  compiler.setTeaVMClasslib(new Int8Array(readFileSync(DIST + "runtime-classlib-teavm.bin")));
  compiler.onDiagnostic((d: Any) =>
    diags.push({ severity: String(d.severity), fileName: d.fileName ?? null, line: Number(d.lineNumber), column: Number(d.columnNumber), message: String(d.message) }),
  );
}, 60_000);

interface Result {
  compile?: ProgramError;
  out: string;
  runtime?: ProgramError;
  /** How much had been printed when the program first read a byte of input. */
  outBeforeFirstRead?: string;
}

/** Same steps as javac.worker.ts + java-run.worker.ts, minus the workers. */
async function run(code: string, input = ""): Promise<Result> {
  diags = [];
  compiler.clearSourceFiles();
  compiler.clearInputClassFiles();
  compiler.clearOutputFiles();
  const prep = prepareSource(code);
  compiler.addSourceFile(prep.fileName, prep.source);
  compiler.addSourceFile("KalamX.java", EXIT_SOURCE);
  if (/\bKalamSc\b/.test(prep.source)) compiler.addSourceFile("KalamSc.java", SCANNER_SOURCE);
  if (!compiler.compile()) return { compile: compileError(diags), out: "" };
  const main = pickMainClass(compiler.detectMainClasses(), prep.publicClass);
  if (!main) return { compile: compileError(diags, true), out: "" };
  compiler.addSourceFile("KalamRun.java", runnerSource(main));
  if (!compiler.compile()) return { compile: compileError(diags), out: "" };
  expect(await compiler.generateWebAssembly({ outputName: "app", mainClass: "KalamRun", optimizationLevel: "SIMPLE" })).toBe(true);
  const wasm = compiler.getWebAssemblyOutputFile("app.wasm");
  const bytes = new TextEncoder().encode(input);
  let pos = 0;
  let out = "";
  let err = "";
  let firstRead: string | undefined;
  const program = await load(new Uint8Array(wasm.buffer, wasm.byteOffset, wasm.byteLength), {
    stackDeobfuscator: { enabled: true, infoLocation: "embedded", path: DIST + "compiler.wasm-deobfuscator.wasm" },
    installImports(i: Any) {
      i.teavmConsole ??= {};
      i.teavmConsole.readStdin = () => {
        firstRead ??= out;
        return pos < bytes.length ? bytes[pos++] : -1;
      };
      i.teavmConsole.putcharStdout = (c: number) => (out += String.fromCharCode(c & 0xffff));
      i.teavmConsole.putcharStderr = (c: number) => (err += String.fromCharCode(c & 0xffff));
    },
  });
  await new Promise<void>((resolve) => program.exports.main([], () => resolve()));
  const res: Result = { out };
  if (firstRead !== undefined) res.outBeforeFirstRead = firstRead;
  const at = err.indexOf(EXCEPTION_MARKER);
  if (at >= 0) {
    const trace = err.slice(at + EXCEPTION_MARKER.length);
    const ex = parseStackTrace(trace, declaredClasses(code));
    res.runtime = { kind: "runtime", type: ex.type, message: ex.message, line: ex.line, raw: unmangle(trace) };
  }
  const ex = err.indexOf(EXIT_MARKER);
  if (ex >= 0) res.runtime = { kind: "runtime", type: "exit", message: err.slice(ex + EXIT_MARKER.length).trim(), raw: "" };
  return res;
}

const INPUTS: Record<string, string> = {
  name_age: "Asha\n12\n",
  guess: Array.from({ length: 20 }, (_, i) => `${i + 1}\n`).join(""),
  string_fun: "Robokalam\n",
  shopping_list: "pen\nbook\ndone\n",
};
const DEFAULT_INPUT = "7\n3\n4\n5\n6\n2\n8\n9\n1\n10\n";

describe("every Java example compiles and runs", () => {
  for (const ex of JAVA_EXAMPLES) {
    it(ex.id, async () => {
      const r = await run(ex.code, ex.input ? (INPUTS[ex.id] ?? DEFAULT_INPUT) : "");
      expect(r.compile, r.compile?.raw).toBeUndefined();
      expect(r.runtime, r.runtime?.raw).toBeUndefined();
      expect(r.out.length).toBeGreaterThan(0);
    }, 30_000);
  }
});

describe("Java programs", () => {
  it("reads input with Scanner", async () => {
    const r = await run(`import java.util.Scanner;
public class Main { public static void main(String[] a) { Scanner sc = new Scanner(System.in); int x = sc.nextInt(); String w = sc.next(); System.out.println(x * 2 + w); } }`, "21 hi\n");
    expect(r.out).toBe("42hi\n");
  }, 30_000);

  it("shows each prompt before waiting for that line (Scanner reads one line at a time)", async () => {
    const code = `import java.util.*;
public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    System.out.print("Name? ");
    String name = sc.nextLine();
    System.out.print("Age? ");
    int age = sc.nextInt();
    sc.nextLine();
    System.out.print("City? ");
    String city = sc.nextLine();
    System.out.println(name + "|" + age + "|" + city + "|" + sc.hasNextLine());
  }
}`;
    const r = await run(code, "Asha K\n12\nPune\n");
    expect(r.outBeforeFirstRead).toBe("Name? ");
    expect(r.out).toBe("Name? Age? City? Asha K|12|Pune|false\n");
  }, 30_000);

  it("explains typing words where Scanner wanted a number", async () => {
    const code = `import java.util.Scanner;\npublic class Main {\n  public static void main(String[] a) {\n    Scanner sc = new Scanner(System.in);\n    int n = sc.nextInt();\n  }\n}`;
    const r = await run(code, "ten\n");
    expect(r.runtime).toMatchObject({ type: "InputMismatchException", line: 5 });
    expect(r.runtime!.raw).not.toContain("KalamSc");
    expect(explainError("java", r.runtime!, code)).toMatchObject({ id: "java_input_mismatch", params: { typed: "ten" } });
  }, 30_000);

  it("explains running out of input", async () => {
    const r = await run(`import java.util.*;\npublic class Main { public static void main(String[] a) { new Scanner(System.in).nextInt(); } }`, "");
    expect(explainError("java", r.runtime!, "").id).toBe("java_no_more_input");
  }, 30_000);

  it("uses a non-Main public class name", async () => {
    expect((await run(`public class Hello { public static void main(String[] a) { System.out.println("hey"); } }`)).out).toBe("hey\n");
  }, 30_000);

  it("ends quietly on System.exit(0) and reports other codes", async () => {
    const ok = await run(`public class Main { public static void main(String[] a) { System.out.println("a"); System.exit(0); System.out.println("b"); } }`);
    expect(ok).toEqual({ out: "a\n" });
    const bad = await run(`public class Main { public static void main(String[] a) { System.exit(3); } }`);
    expect(bad.runtime).toMatchObject({ type: "exit", message: "3" });
  }, 30_000);

  it("finds the student's line for an exception", async () => {
    const r = await run(`public class Main {
  public static void main(String[] a) {
    int zero = 0;
    System.out.println(10 / zero);
  }
}`);
    expect(r.runtime).toMatchObject({ type: "ArithmeticException", line: 4 });
    expect(explainError("java", r.runtime!, "").id).toBe("java_div_zero");
  }, 30_000);
});

describe("javac errors are explained", () => {
  const cases: [string, string, string, number?][] = [
    ["missing semicolon", `public class Main { public static void main(String[] a) {\n  int x = 5\n  System.out.println(x);\n} }`, "java_missing_semicolon", 2],
    ["missing import", `public class Main { public static void main(String[] a) {\n  Scanner sc = new Scanner(System.in);\n} }`, "java_missing_import", 2],
    ["typo", `public class Main { public static void main(String[] a) {\n  int score = 1;\n  System.out.println(scroe);\n} }`, "java_symbol_typo", 3],
    ["string into int", `public class Main { public static void main(String[] a) {\n  int n = "5";\n} }`, "java_string_to_number", 2],
    ["no main", `public class Main { }`, "java_no_main"],
    ["unclosed string", `public class Main { public static void main(String[] a) {\n  System.out.println("hi);\n} }`, "java_unclosed_string", 2],
  ];
  for (const [name, code, id, line] of cases) {
    it(name, async () => {
      const r = await run(code);
      expect(r.compile, r.out).toBeDefined();
      const e = explainError("java", r.compile!, code);
      expect(e.id, r.compile!.raw).toBe(id);
      if (line) expect(e.line).toBe(line);
    }, 30_000);
  }
});

describe("helpers", () => {
  it("keeps columns when replacing System.exit", () => {
    const p = prepareSource(`public class Demo { void f() { System.exit(1); } }`);
    expect(p.fileName).toBe("Demo.java");
    expect(p.source.length).toBe(`public class Demo { void f() { System.exit(1); } }`.length);
    expect(p.source).toContain("KalamX.exit(1)");
  });
  it("ignores classes and exits inside strings and comments", () => {
    const p = prepareSource(`// public class Nope\nclass A { String s = "System.exit(1)"; }`);
    expect(p.publicClass).toBeNull();
    expect(p.source).toContain('"System.exit(1)"');
    expect(codeOnly(`a "b" e // c`)).toBe("a     e     ");
  });
  it("swaps Scanner only when java.util is imported", () => {
    const code = `import java.util.Scanner;\nclass A { java.util.Scanner b; Scanner c = new Scanner(System.in); String s = "Scanner"; }`;
    const p = prepareSource(code);
    expect(p.source.length).toBe(code.length);
    expect(p.source.split("\n")[0].trim()).toBe("");
    expect(p.source).toContain("KalamSc c = new KalamSc(System.in)");
    expect(p.source).toContain('"Scanner"');
    expect(prepareSource("class A { Scanner s; }").source).toBe("class A { Scanner s; }");
    expect(unmangle("cannot find symbol: method nextInteger() in KalamSc")).toBe("cannot find symbol: method nextInteger() in Scanner");
  });
  it("prefers the public class's main", () => {
    expect(pickMainClass(["Helper", "Main", "KalamRun"], "Main")).toBe("Main");
    expect(pickMainClass(["Helper"], null)).toBe("Helper");
    expect(pickMainClass(["KalamRun"], null)).toBeNull();
  });
});
