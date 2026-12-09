import type { ProgramError, Runner, RunEvent, RunResult } from "./types";
import { CLIENT_LIMITS } from "../config";

/** "Active" seconds a program may run (time waiting for the student to type doesn't count). */
const ACTIVE_LIMIT_MS = CLIENT_LIMITS.browserRunSeconds * 1000;
/** How long a program may wait for typing before it is stopped. */
const IDLE_INPUT_LIMIT_MS = 300_000;

const NO_INPUT_RAW = "This page is not cross-origin isolated, so the program can't wait for typing.";

interface WorkerError {
  name: string;
  message: string;
  line?: number;
  column?: number;
  raw: string;
}

/** Runs JavaScript in a fresh worker per run: nothing to download, works offline. */
export class JsRunner implements Runner {
  private program: Worker | null = null;
  private ctrl: Int32Array | null = null;
  private data: Uint8Array | null = null;
  private finishFn: ((r: RunResult) => void) | null = null;

  preload(): void {}

  run(code: string, onEvent: (e: RunEvent) => void): Promise<RunResult> {
    this.stop();
    const started = performance.now();
    return new Promise<RunResult>((resolve) => {
      let done = false;
      const finish = (r: RunResult) => {
        if (done) return;
        done = true;
        window.clearInterval(timer);
        this.program?.terminate();
        this.program = null;
        this.finishFn = null;
        resolve({ ...r, timeMs: Math.round(performance.now() - started) });
      };
      this.finishFn = finish;
      onEvent({ type: "status", status: "running" });

      const isolated = typeof SharedArrayBuffer !== "undefined" && self.crossOriginIsolated;
      this.ctrl = isolated ? new Int32Array(new SharedArrayBuffer(16)) : null;
      this.data = isolated ? new Uint8Array(new SharedArrayBuffer(64 * 1024)) : null;
      const worker = new Worker(new URL("./js/js-run.worker.ts", import.meta.url), { type: "module" });
      this.program = worker;
      let waiting = false;
      let active = 0;
      let idle = 0;
      let last = performance.now();
      const timer = window.setInterval(() => {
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
          if (m.syntax) {
            const s = m.syntax as { message: string; line: number; column: number };
            finish({ ok: false, error: { kind: "compile", type: "SyntaxError", message: s.message, line: s.line, column: s.column, raw: `main.js:${s.line}:${s.column}\nSyntaxError: ${s.message}` } });
            return;
          }
          const e = m.error as WorkerError | null;
          if (!e) return finish({ ok: true });
          const error: ProgramError =
            e.name === "KalamNoInput"
              ? { kind: "runtime", type: "KalamNoInput", message: "KALAM_NO_INPUT", raw: NO_INPUT_RAW }
              : { kind: "runtime", type: e.name, message: e.message, line: e.line, column: e.column, raw: e.raw };
          finish({ ok: false, error });
        }
      };
      worker.onerror = (e) => finish({ ok: false, error: { kind: "system", type: "js_start", message: e.message || "worker failed", raw: e.message || "The JavaScript worker could not start." } });
      worker.postMessage({ code, ctrl: this.ctrl?.buffer ?? null, data: this.data?.buffer ?? null });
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
    this.finishFn?.({ ok: false, stopped: true });
  }
}
