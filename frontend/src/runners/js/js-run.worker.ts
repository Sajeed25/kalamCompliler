/// <reference lib="webworker" />
// Runs one JavaScript program. A fresh worker is used for every run, so Stop and the time
// limit can simply terminate it. prompt()/input() block on shared memory (Atomics.wait), like
// the Python, C and Java workers, so programs can ask questions while they run.
//
// The program is evaluated as a classic script named main.js. This needs 'unsafe-eval' in the
// CSP sent with this worker's script only (see server.mjs, nginx.conf, .htaccess).
import { SOURCE_NAME, cleanStack, errorLocation, formatLog, syntaxCheck } from "./shared";

const scope = self as unknown as DedicatedWorkerGlobalScope & Record<string, unknown>;

let ctrl: Int32Array | null = null; // [0] input state 0=idle 1=ready 2=cancel, [1] length
let data: Uint8Array | null = null;
let noInput = false;
let finished = false;

let outBuf = "";
let lastFlush = 0;

function flush() {
  if (outBuf) scope.postMessage({ type: "stdout", text: outBuf });
  outBuf = "";
  lastFlush = performance.now();
}

function out(text: string) {
  outBuf += text;
  if (outBuf.length > 4096 || performance.now() - lastFlush > 33) flush();
}

function err(text: string) {
  flush();
  scope.postMessage({ type: "stderr", text });
}

class KalamNoInput extends Error {
  constructor() {
    super("KALAM_NO_INPUT");
    this.name = "KalamNoInput";
  }
}

/** Wait for the student to type a line. null = no more input. */
function readLine(): string | null {
  flush();
  if (!ctrl || !data) {
    noInput = true;
    throw new KalamNoInput();
  }
  Atomics.store(ctrl, 0, 0);
  scope.postMessage({ type: "input" });
  Atomics.wait(ctrl, 0, 0);
  const state = Atomics.load(ctrl, 0);
  Atomics.store(ctrl, 0, 0);
  if (state !== 1) return null;
  return new TextDecoder().decode(data.slice(0, Atomics.load(ctrl, 1))).replace(/\r?\n$/, "");
}

function ask(question?: unknown): string | null {
  if (question !== undefined && question !== null && String(question) !== "") out(String(question) + (/\s$/.test(String(question)) ? "" : " "));
  return readLine();
}

// ---- timers: the program is finished when its code has run and no timer is left.
type TimerFn = (fn: () => void, ms?: number) => number;
const realSetTimeout = scope.setTimeout.bind(scope) as TimerFn;
const realClearTimeout = scope.clearTimeout.bind(scope) as (id: number) => void;
const realSetInterval = scope.setInterval.bind(scope) as TimerFn;
const realClearInterval = scope.clearInterval.bind(scope) as (id: number) => void;
const pending = new Set<number>();
const intervals = new Set<number>();
let mainDone = false;

function checkDone() {
  if (!mainDone || finished) return;
  // Let promise callbacks (await, .then) run before deciding nothing is left.
  realSetTimeout(() => {
    if (!finished && pending.size === 0 && intervals.size === 0) finish(null);
  }, 0);
}

function guarded(fn: unknown, args: unknown[]) {
  if (finished) return;
  try {
    if (typeof fn === "function") fn(...args);
  } catch (e) {
    finish(e);
  }
}

function installGlobals() {
  const log = (...args: unknown[]) => out(formatLog(args) + "\n");
  const error = (...args: unknown[]) => err(formatLog(args) + "\n");
  const counts = new Map<string, number>();
  const timers = new Map<string, number>();
  let indent = "";
  const con = {
    log: (...a: unknown[]) => log(...(indent ? [indent + formatLog(a)] : a)),
    info: (...a: unknown[]) => con.log(...a),
    debug: (...a: unknown[]) => con.log(...a),
    warn: (...a: unknown[]) => error(...a),
    error: (...a: unknown[]) => error(...a),
    table: (...a: unknown[]) => con.log(...a),
    dir: (...a: unknown[]) => con.log(...a),
    clear: () => {},
    group: (...a: unknown[]) => {
      if (a.length) con.log(...a);
      indent += "  ";
    },
    groupEnd: () => {
      indent = indent.slice(2);
    },
    count: (label = "default") => {
      counts.set(label, (counts.get(label) ?? 0) + 1);
      con.log(`${label}: ${counts.get(label)}`);
    },
    time: (label = "default") => void timers.set(label, performance.now()),
    timeEnd: (label = "default") => {
      const t = timers.get(label);
      if (t !== undefined) con.log(`${label}: ${(performance.now() - t).toFixed(3)}ms`);
      timers.delete(label);
    },
    assert: (ok: unknown, ...a: unknown[]) => {
      if (!ok) error("Assertion failed" + (a.length ? ": " + formatLog(a) : ""));
    },
  };
  scope.console = con;
  scope.prompt = (q?: unknown) => ask(q);
  scope.input = (q?: unknown) => ask(q) ?? "";
  scope.alert = (m?: unknown) => out((m === undefined ? "" : String(m)) + "\n");
  scope.confirm = (q?: unknown) => /^\s*(y|yes|ok|true|ha|haan|అవును|हाँ|ہاں)\s*$/i.test(ask(String(q ?? "") + " (y/n)") ?? "");
  scope.setTimeout = (fn: unknown, ms?: number, ...args: unknown[]) => {
    const id = realSetTimeout(() => {
      pending.delete(id);
      guarded(fn, args);
      checkDone();
    }, ms);
    pending.add(id);
    return id;
  };
  scope.clearTimeout = (id: number) => {
    pending.delete(id);
    realClearTimeout(id);
    checkDone();
  };
  scope.setInterval = (fn: unknown, ms?: number, ...args: unknown[]) => {
    const id = realSetInterval(() => guarded(fn, args), ms);
    intervals.add(id);
    return id;
  };
  scope.clearInterval = (id: number) => {
    intervals.delete(id);
    realClearInterval(id);
    checkDone();
  };
}

function finish(e: unknown) {
  if (finished) return;
  finished = true;
  flush();
  let error: { name: string; message: string; line?: number; column?: number; raw: string } | null = null;
  if (e != null) {
    if (e instanceof KalamNoInput || (noInput && !ctrl)) {
      error = { name: "KalamNoInput", message: "KALAM_NO_INPUT", raw: "This page is not cross-origin isolated, so the program can't wait for typing." };
    } else if (e instanceof Error) {
      const loc = errorLocation(e.stack);
      error = { name: e.name, message: e.message, line: loc?.line, column: loc?.column, raw: cleanStack(e.name, e.message, e.stack) };
    } else {
      error = { name: "Uncaught", message: formatLog([e]), raw: `Uncaught ${formatLog([e])}` };
    }
  }
  self.postMessage({ type: "done", error });
}

scope.onmessage = (ev: MessageEvent) => {
  const msg = ev.data as { code: string; ctrl: SharedArrayBuffer | null; data: SharedArrayBuffer | null };
  ctrl = msg.ctrl ? new Int32Array(msg.ctrl) : null;
  data = msg.data ? new Uint8Array(msg.data) : null;
  const bad = syntaxCheck(msg.code);
  if (bad) {
    scope.postMessage({ type: "done", syntax: bad });
    return;
  }

  scope.onerror = (e) => {
    e.preventDefault();
    finish(e.error ?? new Error(String(e.message)));
  };
  scope.onunhandledrejection = (e) => {
    e.preventDefault();
    finish(e.reason);
  };
  installGlobals();
  try {
    (0, eval)(`${msg.code}\n//# sourceURL=${SOURCE_NAME}`);
    mainDone = true;
    checkDone();
  } catch (e) {
    finish(e);
  }
};
