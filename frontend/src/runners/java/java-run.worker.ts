/// <reference lib="webworker" />
// Runs one compiled Java program (TeaVM WebAssembly). A fresh worker is used for every run,
// so Stop and time limits can simply terminate it. Keyboard input blocks on shared memory
// (Atomics.wait), like the Python and C workers, so Scanner works interactively.
import { EXCEPTION_MARKER, EXIT_MARKER, trapToException } from "./shared";

const scope = self as unknown as DedicatedWorkerGlobalScope;

type Program = { exports: { main(args: string[], done: () => void): void }; instance: WebAssembly.Instance; module: WebAssembly.Module };
type LoadFn = (wasm: string | Uint8Array, opts?: object) => Promise<Program>;

let ctrl: Int32Array | null = null; // [0] input state 0=idle 1=ready 2=cancel, [1] length
let data: Uint8Array | null = null;
let pending: Uint8Array = new Uint8Array(0);
let pos = 0;
let stdinEOF = false;
let noInput = false;

let outBuf = "";
let lastFlush = 0;
let errLine = "";
let tail = ""; // everything after a marker (exception trace or exit code)
let inTail = false;

function flush() {
  if (outBuf) scope.postMessage({ type: "stdout", text: outBuf });
  outBuf = "";
  lastFlush = performance.now();
}

function readLine(): Uint8Array | null {
  flush();
  if (!ctrl || !data) {
    noInput = true;
    return null;
  }
  Atomics.store(ctrl, 0, 0);
  scope.postMessage({ type: "input" });
  Atomics.wait(ctrl, 0, 0);
  const state = Atomics.load(ctrl, 0);
  Atomics.store(ctrl, 0, 0);
  if (state !== 1) return null;
  return data.slice(0, Atomics.load(ctrl, 1));
}

function readStdin(): number {
  if (pos >= pending.length) {
    if (stdinEOF) return -1;
    const line = readLine();
    if (line === null) {
      stdinEOF = true;
      return -1;
    }
    pending = line;
    pos = 0;
    if (!pending.length) return -1;
  }
  return pending[pos++];
}

function putStdout(ch: number) {
  outBuf += String.fromCharCode(ch & 0xffff);
  if (outBuf.length > 4096 || performance.now() - lastFlush > 33) flush();
}

function putStderr(ch: number) {
  const c = String.fromCharCode(ch & 0xffff);
  if (inTail) {
    tail += c;
    return;
  }
  errLine += c;
  if (c !== "\n") return;
  if (errLine.startsWith(EXCEPTION_MARKER) || errLine.startsWith(EXIT_MARKER)) {
    inTail = true;
    tail = errLine;
  } else {
    flush();
    scope.postMessage({ type: "stderr", text: errLine });
  }
  errLine = "";
}

/** Map WebAssembly code offsets in a JS stack back to Java class/line (TeaVM debug info). */
async function javaFrames(load: LoadFn, base: string, program: Program | null, stack: string): Promise<string[]> {
  if (!program) return [];
  try {
    const deob = await load(base + "compiler.wasm-deobfuscator.wasm");
    const exportsObj = deob.instance.exports as Record<string, WebAssembly.Global>;
    const d = exportsObj.createForModule.value(program.module) as { deobfuscate(o: number[]): ArrayLike<{ className: string; method: string; line: number }> } | null;
    const offsets = [...stack.matchAll(/wasm-function\[\d+\]:0x([0-9a-f]+)/g)].map((m) => parseInt(m[1], 16));
    return Array.from(d?.deobfuscate(offsets) ?? [], (f) => `\tat ${f.className}.${f.method}(${f.className.split(".").pop()?.split("$")[0]}.java:${f.line})`);
  } catch {
    return [];
  }
}

scope.onmessage = async (ev: MessageEvent) => {
  const msg = ev.data as { wasm: Uint8Array; base: string; ctrl: SharedArrayBuffer | null; data: SharedArrayBuffer | null };
  ctrl = msg.ctrl ? new Int32Array(msg.ctrl) : null;
  data = msg.data ? new Uint8Array(msg.data) : null;
  let program: Program | null = null;
  let load: LoadFn | null = null;

  const finish = async (trap: unknown) => {
    if (errLine) putStderr(10);
    flush();
    let exception: string | null = null;
    let exitCode = 0;
    if (tail.startsWith(EXIT_MARKER)) exitCode = parseInt(tail.slice(EXIT_MARKER.length), 10) || 1;
    else if (tail.startsWith(EXCEPTION_MARKER)) exception = tail.slice(EXCEPTION_MARKER.length).trim();
    if (trap != null && exception === null) {
      const e = trap as Error;
      const { type, message } = trapToException(String(e?.message ?? e), e?.name);
      const frames = load ? await javaFrames(load, msg.base, program, String(e?.stack ?? "")) : [];
      exception = [`java.lang.${type}${message ? ": " + message : ""}`, ...frames].join("\n");
    }
    scope.postMessage({ type: "done", exception, exitCode, noInput: noInput && !ctrl });
  };

  // A trap after the program paused (e.g. Thread.sleep) surfaces as an uncaught error here.
  scope.onerror = (e) => {
    e.preventDefault();
    void finish(e.error ?? new Error(String(e.message)));
  };
  scope.onunhandledrejection = (e) => {
    e.preventDefault();
    void finish(e.reason);
  };

  try {
    ({ load } = (await import(/* @vite-ignore */ msg.base + "compiler.wasm-runtime.js")) as { load: LoadFn });
    program = await load(msg.wasm, {
      stackDeobfuscator: { enabled: true, infoLocation: "embedded", path: msg.base + "compiler.wasm-deobfuscator.wasm" },
      installImports(imports: Record<string, Record<string, unknown>>) {
        imports.teavmConsole ??= {};
        imports.teavmConsole.readStdin = readStdin;
        imports.teavmConsole.putcharStdout = putStdout;
        imports.teavmConsole.putcharStderr = putStderr;
      },
    });
    const p = program;
    await new Promise<void>((resolve) => {
      p.exports.main([], () => resolve());
      // Some builds end without calling back: check the runtime's own "stopped" flag too.
      const stopped = (p.instance.exports as Record<string, unknown>).teavm_stopped as (() => number) | undefined;
      if (stopped) {
        const poll = () => (stopped() ? resolve() : setTimeout(poll, 20));
        setTimeout(poll, 20);
      }
    });
    await finish(null);
  } catch (e) {
    await finish(e);
  }
};
