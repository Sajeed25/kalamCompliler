/// <reference lib="webworker" />
// Compiles Java inside the browser: OpenJDK's javac turns the source into class files,
// then TeaVM turns those into a WebAssembly program. Both are one WebAssembly module,
// self-hosted under /java/. Kept alive between runs so later compiles are fast.
import { EXIT_SOURCE, SCANNER_SOURCE, pickMainClass, prepareSource, runnerSource, type JavaDiag } from "./shared";

const scope = self as unknown as DedicatedWorkerGlobalScope;

interface TeaVMCompiler {
  addSourceFile(path: string, content: string): void;
  clearSourceFiles(): void;
  clearInputClassFiles(): void;
  clearOutputFiles(): void;
  setSdk(content: Int8Array): void;
  setTeaVMClasslib(content: Int8Array): void;
  onDiagnostic(listener: (d: Record<string, unknown>) => void): void;
  compile(): boolean;
  detectMainClasses(): string[];
  generateWebAssembly(options: Record<string, unknown>): Promise<boolean> | boolean;
  getWebAssemblyOutputFile(name: string): Int8Array | null;
}
type LoadFn = (wasm: string | Uint8Array, opts?: object) => Promise<{ exports: { createCompiler(): TeaVMCompiler } }>;

let base = "";
let ready: Promise<TeaVMCompiler> | null = null;
let diags: JavaDiag[] = [];
const totals = new Map<string, number>();
const got = new Map<string, number>();

function progress() {
  let total = 0;
  let loaded = 0;
  for (const [k, v] of totals) {
    total += v;
    loaded += got.get(k) ?? 0;
  }
  if (total > 0) scope.postMessage({ type: "progress", loaded, total });
}

/** Download one file with progress. *.kgz files are gzip-compressed (see scripts/copy-runtimes.mjs). */
async function download(name: string, expected: number): Promise<Uint8Array> {
  const packed = name.endsWith(".kgz");
  const res = await fetch(base + name);
  if (!res.ok || !res.body) throw new Error(`Could not download ${name} (HTTP ${res.status})`);
  totals.set(name, Number(res.headers.get("content-length") ?? 0) || expected);
  const chunks: Uint8Array[] = [];
  const reader = res.body.getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    chunks.push(value);
    got.set(name, (got.get(name) ?? 0) + value.byteLength);
    progress();
  }
  let bytes = new Uint8Array(chunks.reduce((n, c) => n + c.byteLength, 0));
  let off = 0;
  for (const c of chunks) {
    bytes.set(c, off);
    off += c.byteLength;
  }
  // Some servers decompress for us anyway: only gunzip if the gzip magic bytes are there.
  if (packed && bytes[0] === 0x1f && bytes[1] === 0x8b) {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip") as unknown as TransformStream<Uint8Array, Uint8Array>);
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return bytes;
}

function load(): Promise<TeaVMCompiler> {
  if (!ready) {
    ready = (async () => {
      const [{ load: loadModule }, wasm, sdk, classlib] = await Promise.all([
        import(/* @vite-ignore */ base + "compiler.wasm-runtime.js") as Promise<{ load: LoadFn }>,
        download("compiler.wasm.kgz", 1_862_929),
        download("compile-classlib-teavm.bin", 221_666),
        download("runtime-classlib-teavm.bin.kgz", 2_329_779),
      ]);
      const c = (await loadModule(wasm)).exports.createCompiler();
      c.setSdk(new Int8Array(sdk.buffer, sdk.byteOffset, sdk.byteLength));
      c.setTeaVMClasslib(new Int8Array(classlib.buffer, classlib.byteOffset, classlib.byteLength));
      c.onDiagnostic((d) => {
        const get = (k: string) => {
          try {
            return d[k];
          } catch {
            return undefined;
          }
        };
        const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? -1));
        diags.push({
          severity: String(get("severity") ?? "error"),
          fileName: get("fileName") == null ? null : String(get("fileName")),
          line: num(get("lineNumber")),
          column: num(get("columnNumber")),
          message: String(get("message") ?? ""),
        });
      });
      return c;
    })();
    ready.catch(() => (ready = null));
  }
  return ready;
}

async function compile(id: number, code: string) {
  const c = await load();
  scope.postMessage({ type: "compiling", id });
  const { fileName, source, publicClass } = prepareSource(code);
  diags = [];
  c.clearSourceFiles();
  c.clearInputClassFiles();
  c.clearOutputFiles();
  c.addSourceFile(fileName, source);
  c.addSourceFile("KalamX.java", EXIT_SOURCE);
  if (/\bKalamSc\b/.test(source)) c.addSourceFile("KalamSc.java", SCANNER_SOURCE);
  if (!c.compile()) return scope.postMessage({ type: "compiled", id, ok: false, diags });
  const mainClass = pickMainClass(c.detectMainClasses(), publicClass);
  if (!mainClass) return scope.postMessage({ type: "compiled", id, ok: false, diags: [], noMain: true });
  const warnings = diags.filter((d) => d.severity !== "error");
  c.addSourceFile("KalamRun.java", runnerSource(mainClass));
  diags = [];
  if (!c.compile()) return scope.postMessage({ type: "compiled", id, ok: false, diags });
  diags = [];
  const ok = await c.generateWebAssembly({ outputName: "app", mainClass: "KalamRun", optimizationLevel: "SIMPLE" });
  const out = ok ? c.getWebAssemblyOutputFile("app.wasm") : null;
  if (!out) return scope.postMessage({ type: "compiled", id, ok: false, diags, generator: true });
  const wasm = new Uint8Array(out.byteLength);
  wasm.set(new Uint8Array(out.buffer, out.byteOffset, out.byteLength));
  scope.postMessage({ type: "compiled", id, ok: true, wasm, diags: warnings, mainClass }, [wasm.buffer]);
}

scope.onmessage = (ev: MessageEvent) => {
  const msg = ev.data;
  if (msg.type === "init") {
    base = msg.base;
    load().then(
      () => scope.postMessage({ type: "ready" }),
      (e) => scope.postMessage({ type: "failed", message: String((e as Error)?.message ?? e) }),
    );
  } else if (msg.type === "compile") {
    compile(msg.id, msg.code).catch((e) => scope.postMessage({ type: "failed", id: msg.id, message: String((e as Error)?.message ?? e) }));
  }
};
