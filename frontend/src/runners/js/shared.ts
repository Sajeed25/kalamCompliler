// Pure helpers for running JavaScript in a worker (unit-tested in js.test.ts).
import { parse } from "acorn";

/** The student's code runs as a script named main.js, so stack traces say "main.js:LINE:COL". */
export const SOURCE_NAME = "main.js";

export interface JsSyntaxError {
  message: string;
  line: number;
  column: number;
}

/**
 * Check the program before running it. The browser's own SyntaxError from eval() has no line
 * number, so the acorn parser finds where the mistake is.
 */
export function syntaxCheck(code: string): JsSyntaxError | null {
  try {
    parse(code, { ecmaVersion: "latest", sourceType: "script", allowHashBang: true });
    return null;
  } catch (e) {
    const err = e as Error & { loc?: { line: number; column: number } };
    return {
      message: err.message.replace(/\s*\(\d+:\d+\)$/, ""),
      line: err.loc?.line ?? 1,
      column: (err.loc?.column ?? 0) + 1,
    };
  }
}

/** Where in main.js an error happened (first frame in the student's code). */
export function errorLocation(stack: string | undefined): { line: number; column: number } | null {
  const m = new RegExp(`${SOURCE_NAME.replace(".", "\\.")}:(\\d+):(\\d+)`).exec(stack ?? "");
  return m ? { line: +m[1], column: +m[2] } : null;
}

/** The error as students see it: "TypeError: ...", then only the frames in their code. */
export function cleanStack(name: string, message: string, stack: string | undefined): string {
  const frames = (stack ?? "")
    .split("\n")
    .filter((l) => l.includes(SOURCE_NAME))
    .map((l) => "    " + l.trim().replace(/\(?[^\s(]*main\.js/, (m) => (m.startsWith("(") ? "(" : "") + SOURCE_NAME));
  return [`${name}: ${message}`, ...frames].join("\n");
}

// ---------------------------------------------------------------- console.log formatting (like Node)

const MAX_DEPTH = 2;
const MAX_ITEMS = 100;

function quote(s: string): string {
  return `'${s.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n")}'`;
}

function key(k: string): string {
  return /^[A-Za-z_$][\w$]*$/.test(k) ? k : quote(k);
}

function wrap(open: string, items: string[], close: string): string {
  if (!items.length) return open + close;
  const oneLine = `${open} ${items.join(", ")} ${close}`;
  if (oneLine.length <= 72 && !items.some((i) => i.includes("\n"))) return oneLine;
  return `${open}\n${items.map((i) => "  " + i.replace(/\n/g, "\n  ")).join(",\n")}\n${close}`;
}

export function inspect(value: unknown, depth = 0, seen: Set<object> = new Set()): string {
  switch (typeof value) {
    case "string":
      return depth === 0 ? value : quote(value);
    case "number":
      return Object.is(value, -0) ? "-0" : String(value);
    case "bigint":
      return `${value}n`;
    case "boolean":
    case "undefined":
      return String(value);
    case "symbol":
      return value.toString();
    case "function": {
      const src = Function.prototype.toString.call(value);
      if (/^class\b/.test(src)) return `[class ${value.name || "(anonymous)"}]`;
      return `[Function: ${value.name || "(anonymous)"}]`;
    }
  }
  if (value === null) return "null";
  const obj = value as object;
  if (seen.has(obj)) return "[Circular]";
  if (obj instanceof Error) return obj.stack && depth === 0 ? cleanStack(obj.name, obj.message, obj.stack) : `${obj.name}: ${obj.message}`;
  if (obj instanceof Date) return isNaN(obj.getTime()) ? "Invalid Date" : obj.toISOString();
  if (obj instanceof RegExp) return String(obj);
  if (depth > MAX_DEPTH) return Array.isArray(obj) ? "[Array]" : "[Object]";
  seen.add(obj);
  try {
    const inner = (v: unknown) => inspect(v, depth + 1, seen);
    if (Array.isArray(obj)) {
      const items: string[] = [];
      let holes = 0;
      for (let i = 0; i < obj.length && items.length < MAX_ITEMS; i++) {
        if (!(i in obj)) {
          holes++;
          continue;
        }
        if (holes) items.push(`<${holes} empty item${holes > 1 ? "s" : ""}>`);
        holes = 0;
        items.push(inner(obj[i]));
      }
      if (holes) items.push(`<${holes} empty item${holes > 1 ? "s" : ""}>`);
      if (obj.length > MAX_ITEMS) items.push(`... ${obj.length - MAX_ITEMS} more items`);
      return wrap("[", items, "]");
    }
    if (obj instanceof Map) return wrap(`Map(${obj.size}) {`, [...obj].slice(0, MAX_ITEMS).map(([k, v]) => `${inner(k)} => ${inner(v)}`), "}");
    if (obj instanceof Set) return wrap(`Set(${obj.size}) {`, [...obj].slice(0, MAX_ITEMS).map(inner), "}");
    const proto = Object.getPrototypeOf(obj);
    const name = proto && proto !== Object.prototype ? proto.constructor?.name : "";
    const items = Object.keys(obj)
      .slice(0, MAX_ITEMS)
      .map((k) => `${key(k)}: ${inner((obj as Record<string, unknown>)[k])}`);
    return (name ? name + " " : proto === null ? "[Object: null prototype] " : "") + wrap("{", items, "}");
  } finally {
    seen.delete(obj);
  }
}

/** console.log(...args) -> one line of text, with %s %d %i %f %o %O %j %% like Node. */
export function formatLog(args: unknown[]): string {
  if (typeof args[0] === "string" && args.length > 1 && /%[sdifoOjc%]/.test(args[0])) {
    let i = 1;
    const first = args[0].replace(/%([sdifoOjc%])/g, (m, f: string) => {
      if (f === "%") return "%";
      if (i >= args.length) return m;
      const a = args[i++];
      if (f === "s") return typeof a === "string" ? a : inspect(a, 1);
      if (f === "d" || f === "i") return typeof a === "bigint" ? `${a}n` : String(f === "i" ? parseInt(String(a), 10) : Number(a));
      if (f === "f") return String(parseFloat(String(a)));
      if (f === "j") return JSON.stringify(a);
      if (f === "c") return "";
      return inspect(a, 1);
    });
    return [first, ...args.slice(i).map((a) => inspect(a))].join(" ");
  }
  return args.map((a) => inspect(a)).join(" ");
}
