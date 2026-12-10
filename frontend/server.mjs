// Kalam Compiler — tiny web server for Node.js hosting (e.g. Hostinger "Web apps").
// No dependencies. Serves the built site from ./dist with the headers the app needs:
//   * COOP/COEP so Python and C/C++ can pause for typed input
//   * correct file types (wasm, mjs), gzip, long caching for hashed files
//   * /api/* -> the classroom API (classes, PIN logins, assignments, teacher dashboard)
//     when KALAM_DATABASE_URL is set (MySQL on Hostinger, or sqlite: for testing);
//     otherwise 404, and the app is a pure in-browser compiler.
//   C/C++ and Python always run in the student's browser with this server.
//
//   npm run build && npm start        (PORT defaults to 3000)
import { createServer } from "node:http";
import { createReadStream, readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createGzip, constants } from "node:zlib";
import { createApi } from "./server/api.mjs";

const ROOT = resolve(fileURLToPath(new URL("./dist", import.meta.url)));
// Settings can also come from a "kalam.env" file (KEY=value lines) in the repository root
// or next to this file — handy where the hosting panel has no environment-variable settings.
for (const file of [new URL("../kalam.env", import.meta.url), new URL("./kalam.env", import.meta.url)]) {
  try {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
      if (m && !line.trimStart().startsWith("#") && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
    console.log("Loaded settings from", fileURLToPath(file));
  } catch {
    /* no such file */
  }
}

const PORT = Number(process.env.PORT) || 3000;

let api = null;
// Why classroom features are off, for the setup check at /api/health (no secrets: codes only).
let dbProblem = process.env.KALAM_DATABASE_URL ? "starting" : "not_configured";
async function connectDatabase() {
  try {
    api = await createApi(process.env);
    dbProblem = api ? null : "not_configured";
    console.log(api ? `Classroom features ON (database: ${api.db.kind})` : "Classroom features OFF (set KALAM_DATABASE_URL to turn them on)");
  } catch (e) {
    // Keep serving the compiler even if the database is unreachable; log why and try again soon
    // (on shared hosting MySQL is sometimes not ready when the app starts).
    dbProblem = String(e.code || e.errno || "error").slice(0, 40);
    console.error("Classroom features OFF: could not open the database:", e.message, "(retrying in 30 s)");
    setTimeout(connectDatabase, 30_000).unref();
  }
}
await connectDatabase();
const startedAt = new Date().toISOString();

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".zip": "application/zip",
  ".tar": "application/x-tar",
  ".kgz": "application/octet-stream",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
};
const COMPRESSIBLE = new Set([".html", ".js", ".mjs", ".css", ".json", ".webmanifest", ".svg", ".wasm", ".tar", ".txt"]);

const SECURITY_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "Content-Security-Policy":
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
    "font-src 'self' data:; connect-src 'self' https: wss:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; " +
    "form-action 'self'; object-src 'none'",
};

// TeaVM's JavaScript glue (in the Java compiler and every compiled Java program) builds small
// functions with new Function(), and the JavaScript runner evaluates the student's program, so
// only the Java and JavaScript worker scripts may use eval. A dedicated worker follows the CSP
// sent with its own script, so the page itself stays strict.
const EVAL_WORKER = /^\/assets\/(?:java|js)[\w-]*\.worker-[\w-]+\.js$/;
const EVAL_WORKER_CSP = SECURITY_HEADERS["Content-Security-Policy"].replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'");

// The embed widget may be shown inside other websites (school sites, LMS pages). It has no
// accounts or saved data, so being framed is safe.
const EMBED_PAGE = "/embed.html";
const EMBED_CSP = SECURITY_HEADERS["Content-Security-Policy"].replace("frame-ancestors 'none'", "frame-ancestors *");

function cacheControl(urlPath) {
  if (urlPath.startsWith("/assets/")) return "public, max-age=31536000, immutable";
  if (urlPath.startsWith("/pyodide/") || urlPath.startsWith("/clang/") || urlPath.startsWith("/java/")) return "public, max-age=2592000";
  return "no-cache";
}

function send(res, status, headers, body) {
  res.writeHead(status, { ...SECURITY_HEADERS, ...headers });
  res.end(body);
}

function fileFor(urlPath) {
  const clean = normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  const full = resolve(join(ROOT, clean));
  if (full !== ROOT && !full.startsWith(ROOT + sep)) return null; // no ../ tricks
  try {
    const st = statSync(full);
    if (st.isDirectory()) return fileFor(join(urlPath, "index.html"));
    return { full, st };
  } catch {
    return null;
  }
}

const server = createServer((req, res) => {
  let urlPath;
  try {
    urlPath = new URL(req.url ?? "/", "http://x").pathname;
  } catch {
    return send(res, 400, { "Content-Type": "text/plain" }, "Bad request");
  }
  if (urlPath === "/api" || urlPath.startsWith("/api/")) {
    if (urlPath === "/api/health") {
      const body = { server: "kalam-node", node: process.version, started_at: startedAt, database: api ? "connected" : dbProblem === "not_configured" ? "not_configured" : "error", problem: api ? null : dbProblem };
      return send(res, 200, { "Content-Type": "application/json", "Cache-Control": "no-store" }, JSON.stringify(body));
    }
    if (!api) return send(res, 404, { "Content-Type": "application/json", "Cache-Control": "no-store" }, JSON.stringify({ detail: "No Kalam backend on this server" }));
    const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "").split(",")[0].trim();
    api.handle(req, ip).then(
      (r) => send(res, r.status, { "Cache-Control": "no-store", ...r.headers }, r.body),
      () => send(res, 500, { "Content-Type": "application/json" }, JSON.stringify({ detail: "Server error" })),
    );
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { Allow: "GET, HEAD" }, "");

  // Unknown paths get the app (it uses #/ routes, so this is only for typos and old links).
  const found = fileFor(urlPath) ?? fileFor("/index.html");
  if (!found) return send(res, 500, { "Content-Type": "text/plain" }, "Build missing: run `npm run build` first.");
  const { full, st } = found;
  const ext = extname(full).toLowerCase();
  const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const headers = {
    "Content-Type": TYPES[ext] ?? "application/octet-stream",
    "Cache-Control": cacheControl(urlPath),
    ETag: etag,
    "Last-Modified": st.mtime.toUTCString(),
    Vary: "Accept-Encoding",
  };
  if (EVAL_WORKER.test(urlPath)) headers["Content-Security-Policy"] = EVAL_WORKER_CSP;
  if (urlPath === EMBED_PAGE) {
    headers["Content-Security-Policy"] = EMBED_CSP;
    headers["Cross-Origin-Resource-Policy"] = "cross-origin";
  }
  if (req.headers["if-none-match"] === etag) return send(res, 304, headers);

  const gzip = COMPRESSIBLE.has(ext) && st.size > 1024 && /\bgzip\b/.test(String(req.headers["accept-encoding"] ?? ""));
  if (gzip) headers["Content-Encoding"] = "gzip";
  else headers["Content-Length"] = st.size;
  res.writeHead(200, { ...SECURITY_HEADERS, ...headers });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(full);
  stream.on("error", () => res.destroy());
  if (gzip) stream.pipe(createGzip({ level: constants.Z_DEFAULT_COMPRESSION })).pipe(res);
  else stream.pipe(res);
});

server.listen(PORT, () => console.log(`Kalam Compiler web server on port ${PORT} (serving ${ROOT})`));
