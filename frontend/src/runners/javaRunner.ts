import type { ProgramError, Runner, RunEvent, RunResult } from "./types";
import { CLIENT_LIMITS } from "../config";
import { declaredClasses, formatDiagnostics, parseStackTrace, unmangle, type JavaDiag } from "./java/shared";

const javaBase = () => new URL(`${import.meta.env.BASE_URL}java/`, location.origin).href;
/** "Active" seconds a program may run (time waiting for the student to type doesn't count). */
const ACTIVE_LIMIT_MS = CLIENT_LIMITS.browserRunSeconds * 1000;
/** How long a program may wait for typing before it is stopped. */
const IDLE_INPUT_LIMIT_MS = 300_000;

let compiler: Worker | null = null;
let compilerReady: Promise<void> | null = null;
let progressListener: ((loaded: number, total: number) => void) | null = null;

/** One compiler worker for the page (javac + TeaVM), loaded once (~4 MB download). */
function ensureCompiler(): Promise<void> {
  if (compilerReady) return compilerReady;
  const w = new Worker(new URL("./java/javac.worker.ts", import.meta.url), { type: "module" });
  compiler = w;
  compilerReady = new Promise<void>((resolve, reject) => {
    const onMsg = (ev: MessageEvent) => {
      if (ev.data.type === "progress") progressListener?.(ev.data.loaded, ev.data.total);
      else if (ev.data.type === "ready") resolve();
      else if (ev.data.type === "failed" && ev.data.id === undefined) reject(new Error(ev.data.message));
    };
    w.addEventListener("message", onMsg);
    w.addEventListener("error", (e) => reject(new Error(e.message || "The Java compiler could not start")));
  });
  compilerReady.catch(() => {
    compiler?.terminate();
    compiler = null;
    compilerReady = null;
  });
  w.postMessage({ type: "init", base: javaBase() });
  return compilerReady;
}

let nextId = 1;

interface Compiled {
  ok: boolean;
  wasm?: Uint8Array;
  diags: JavaDiag[];
  noMain?: boolean;
  failure?: string;
}

function compile(code: string, onCompiling: () => void): Promise<Compiled> {
  return new Promise((resolve) => {
    const w = compiler!;
    const id = nextId++;
    const onMsg = (ev: MessageEvent) => {
      const m = ev.data;
      if (m.id !== id) return; // a result for an older, stopped run
      if (m.type === "compiling") onCompiling();
      else if (m.type === "compiled") {
        w.removeEventListener("message", onMsg);
        resolve({ ok: m.ok, wasm: m.wasm, diags: m.diags ?? [], noMain: m.noMain });
      } else if (m.type === "failed") {
        w.removeEventListener("message", onMsg);
        resolve({ ok: false, diags: [], failure: m.message });
      }
    };
    w.addEventListener("message", onMsg);
    w.postMessage({ type: "compile", id, code });
  });
}

/** Turn javac diagnostics into a ProgramError (first error decides the explanation). */
export function compileError(diags: JavaDiag[], noMain = false): ProgramError {
  if (noMain) {
    const raw = "error: no main method found. A Java program starts at: public static void main(String[] args)";
    return { kind: "compile", type: "nomain", message: "no main method", raw };
  }
  const errors = diags.filter((d) => d.severity === "error");
  const first = errors.find((d) => !/^Kalam(Run|X|Sc)\.java$/.test(d.fileName ?? "")) ?? errors[0];
  const raw = formatDiagnostics(errors.length ? errors : diags) || "The Java compiler could not build this program.";
  return {
    kind: "compile",
    type: "javac",
    message: first ? unmangle(first.message) : raw,
    line: first && first.line > 0 ? first.line : undefined,
    column: first && first.column > 0 ? first.column : undefined,
    raw,
  };
}

/**
 * Compiles and runs Java entirely in the browser (javac + TeaVM → WebAssembly). Works on
 * any web host; ~4 MB is downloaded once and then cached for offline use.
 */
export class JavaRunner implements Runner {
  private program: Worker | null = null;
  private ctrl: Int32Array | null = null;
  private data: Uint8Array | null = null;
  private finishFn: ((r: RunResult) => void) | null = null;
  private stopped = false;

  preload(): void {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    void ensureCompiler().catch(() => {});
  }

  run(code: string, onEvent: (e: RunEvent) => void): Promise<RunResult> {
    this.stop();
    this.stopped = false;
    const started = performance.now();
    onEvent({ type: "status", status: "loading" });
    return new Promise<RunResult>((resolve) => {
      let done = false;
      let timer: number | undefined;
      const finish = (r: RunResult) => {
        if (done) return;
        done = true;
        window.clearInterval(timer);
        this.program?.terminate();
        this.program = null;
        this.finishFn = null;
        progressListener = null;
        resolve({ ...r, timeMs: Math.round(performance.now() - started) });
      };
      this.finishFn = finish;
      progressListener = (loaded, total) => onEvent({ type: "progress", loaded, total });

      void (async () => {
        try {
          await ensureCompiler();
        } catch (e) {
          const raw = `The Java compiler could not be downloaded or started: ${String((e as Error).message)}`;
          finish({ ok: false, error: { kind: "system", type: "java_load", message: raw, raw } });
          return;
        }
        if (this.stopped) return finish({ ok: false, stopped: true });
        const result = await compile(code, () => onEvent({ type: "status", status: "compiling" }));
        if (this.stopped) return finish({ ok: false, stopped: true });
        if (result.failure) {
          finish({ ok: false, error: { kind: "system", type: "java_load", message: result.failure, raw: result.failure } });
          return;
        }
        if (!result.ok || !result.wasm) return finish({ ok: false, error: compileError(result.diags, result.noMain) });

        // ---- run
        onEvent({ type: "status", status: "running" });
        const isolated = typeof SharedArrayBuffer !== "undefined" && self.crossOriginIsolated;
        this.ctrl = isolated ? new Int32Array(new SharedArrayBuffer(16)) : null;
        this.data = isolated ? new Uint8Array(new SharedArrayBuffer(64 * 1024)) : null;
        const worker = new Worker(new URL("./java/java-run.worker.ts", import.meta.url), { type: "module" });
        this.program = worker;
        let waiting = false;
        let active = 0;
        let idle = 0;
        let last = performance.now();
        timer = window.setInterval(() => {
          const now = performance.now();
          const dt = now - last;
          last = now;
          if (waiting) idle += dt;
          else active += dt;
          if (active > ACTIVE_LIMIT_MS || idle > IDLE_INPUT_LIMIT_MS) {
            finish({ ok: false, error: { kind: "timeout", message: "time limit", raw: `Time limit reached (${active > ACTIVE_LIMIT_MS ? ACTIVE_LIMIT_MS / 1000 + " s of running" : "waited too long for input"}).` } });
          }
        }, 100);
        worker.onmessage = (ev) => {
          const m = ev.data;
          if (m.type === "stdout") {
            waiting = false;
            onEvent({ type: "stdout", text: m.text });
          } else if (m.type === "stderr") {
            onEvent({ type: "stderr", text: m.text });
          } else if (m.type === "input") {
            waiting = true;
            onEvent({ type: "input-request" });
          } else if (m.type === "done") {
            let error: ProgramError | undefined;
            if (m.exception) {
              const ex = parseStackTrace(m.exception, declaredClasses(code));
              if (m.noInput && /NoSuchElement/.test(ex.type)) {
                error = { kind: "runtime", type: "KalamNoInput", message: "KALAM_NO_INPUT", raw: "This page is not cross-origin isolated, so the program can't wait for typing." };
              } else {
                error = { kind: "runtime", type: ex.type, message: ex.message, line: ex.line, raw: unmangle(m.exception) };
              }
            } else if (m.exitCode !== 0) {
              error = { kind: "runtime", type: "exit", message: `exit code ${m.exitCode}`, raw: `Program exited with code ${m.exitCode}.` };
            } else if (m.noInput) {
              error = { kind: "runtime", type: "KalamNoInput", message: "KALAM_NO_INPUT", raw: "This page is not cross-origin isolated, so the program can't wait for typing." };
            }
            finish(error ? { ok: false, error } : { ok: true });
          }
        };
        worker.onerror = (e) => finish({ ok: false, error: { kind: "system", message: e.message, raw: e.message } });
        worker.postMessage({ wasm: result.wasm, base: javaBase(), ctrl: this.ctrl?.buffer ?? null, data: this.data?.buffer ?? null }, [result.wasm.buffer]);
      })();
    });
  }

  sendInput(line: string): void {
    if (!this.ctrl || !this.data) return;
    const enc = new TextEncoder().encode((line + "\n").slice(0, CLIENT_LIMITS.maxInputChars));
    const n = Math.min(enc.length, this.data.length);
    this.data.set(enc.subarray(0, n));
    Atomics.store(this.ctrl, 1, n);
    Atomics.store(this.ctrl, 0, 1);
    Atomics.notify(this.ctrl, 0);
  }

  stop(): void {
    this.stopped = true;
    this.finishFn?.({ ok: false, stopped: true });
  }
}
