# Architecture

```mermaid
flowchart LR
  subgraph Browser["Student's browser (PC, Chromebook, Android tablet)"]
    UI["React UI<br/>CodeMirror editor<br/>EN / TE / HI"]
    EXP["Error explainer<br/>(rules → kid-friendly text)"]
    PYW["Web Worker<br/>Pyodide (Python in WebAssembly)<br/>input() · time.sleep · turtle"]
    TUR["Turtle canvas"]
    CLW["Web Workers<br/>Clang/LLD (WebAssembly) compiles C/C++<br/>+ WASI runner for the program<br/>(when no backend)"]
    SW["Service worker<br/>(offline Python, instant reloads)"]
    LS[("localStorage<br/>autosave · stars · settings")]
    UI <-- "postMessage +<br/>SharedArrayBuffer" --> PYW
    PYW -- drawing ops --> TUR
    UI --> EXP
    UI <-- "compile / run / stdin" --> CLW
    UI --- LS
  end

  subgraph Server["One VPS (Docker Compose)"]
    NGX["nginx<br/>static files · gzip<br/>COOP/COEP + CSP headers"]
    API["FastAPI backend<br/>rate limits · job queue<br/>auth · classes · grader"]
    PIS["Piston<br/>sandboxed gcc / g++<br/>no network, CPU+memory limits"]
    PG[("PostgreSQL<br/>teachers · classes · students<br/>assignments · submissions · shares")]
    VK[("Valkey (Redis)<br/>rate limits")]
    NGX -- "/api (HTTP + WebSocket)" --> API
    API -- "WebSocket /api/v2/connect" --> PIS
    API --> PG
    API --> VK
  end


  UI -- "HTTPS: page, Pyodide files" --> NGX
  UI -- "WSS /api/run/ws (C/C++ runs)" --> NGX
  UI -- "HTTPS /api/* (login, assignments, shares)" --> NGX
```

## How a run works

**Python** never touches the server. The editor sends the code to a Web Worker running
Pyodide. When the program calls `input()`, the worker posts "waiting for input" to the page
and blocks on `Atomics.wait` over a `SharedArrayBuffer`; the page shows an input box inside the
output screen and writes the typed line into the shared buffer. **Stop** sets Pyodide's
interrupt buffer (raises `KeyboardInterrupt`) and, if Python is stuck in native code, the worker
is thrown away and restarted. `turtle` is our own module that sends drawing operations to a
canvas, which animates them at the turtle's speed.

**C/C++ without a backend** (static or Node.js web hosting): `AutoCRunner` asks `/api/config`;
if no backend answers it uses `BrowserCRunner`. A compiler worker loads Clang/LLD built for
WebAssembly from `/clang/` (self-hosted; ~27 MB pre-compressed `.kgz` files, decompressed in the
browser, cached by the service worker), compiles `main.c`/`main.cpp` + the unbuffering runtime to
a WASI program, and a fresh program worker runs it with a small WASI implementation
(`runners/clang/program.worker.ts`: stdout/stderr, blocking stdin over SharedArrayBuffer, clocks,
random, sleep). Stop and the 5 s run limit terminate that worker. Memory is capped at 128 MB by the
linker. Clang's messages use the same `file:line:col: error:` format, and the explainer has rules
for both gcc and clang wording. `kalam-config.json` can force `"cRunner": "server" | "browser"`.

**Java** always runs in the browser (`JavaRunner`), with or without a backend. A long-lived
compiler worker (`runners/java/javac.worker.ts`) loads `@live-codes/java-wasm` from `/java/`
(OpenJDK `javac` + TeaVM in one WebAssembly module, ~4 MB pre-compressed): `javac` makes class
files, TeaVM turns them into a WasmGC program, and a fresh program worker runs it
(`runners/java/java-run.worker.ts`; blocking stdin over SharedArrayBuffer like C). The student's
code is compiled with three small helpers from `runners/java/shared.ts`: `KalamRun` (entry point
that prints uncaught exceptions after a marker so they can be explained), `KalamX` (stands in for
`System.exit`, which TeaVM lacks) and `KalamSc` (a line-at-a-time `java.util.Scanner`: TeaVM's
own reads until the input ends, which would hide prompts). The source is rewritten with
same-length names, so `javac` lines and columns still match what the student sees. WebAssembly
traps become `NullPointerException`, `ArrayIndexOutOfBoundsException` and `StackOverflowError`,
with the line from TeaVM's deobfuscator. `runners/java/java.test.ts` compiles and runs every
Java example with the real compiler in Node.

**JavaScript** always runs in the browser (`JsRunner`). Each run gets a fresh worker
(`runners/js/js-run.worker.ts`) that is thrown away afterwards. The code is first parsed with
acorn (`runners/js/shared.ts`), because V8 reports syntax errors without a line number; then it
is evaluated as a classic script named `main.js` (`//# sourceURL`), so runtime errors carry
`main.js:line:col`. The worker provides `console` (formatted like the browser console),
`prompt()`/`input()` (blocking on SharedArrayBuffer like Python), `alert`/`confirm` and timers;
the run ends when the main code is finished and no timers are left. Only this worker script and
the Java workers are allowed `'unsafe-eval'` (see SECURITY.md).

**Embed widget**: `embed.html` (`src/embed.tsx`, a second Vite entry) is a small editor with Run,
output, friendly errors and turtle, reading `#lang=…&code=…&ui=…`. It keeps nothing and has no
accounts. It is the only page other websites may frame (`frame-ancestors *`,
`Cross-Origin-Resource-Policy: cross-origin`). Inside another site it isn't cross-origin
isolated, so a program that asks for input shows a link to open it in the full compiler.

**C/C++ with a backend** opens a WebSocket to `/api/run/ws`:

```
browser → {type:"run", language:"c", code, client_id}
server  → status: loading → compiling → running
server  → stdout / stderr chunks           (streamed)
server  → input-request                    (program is blocked reading stdin)
browser → {type:"stdin", data:"21\n"}
browser → {type:"stop"}                    (optional)
server  → done {ok, error?, warnings?, timeMs}
```

The backend checks rate limits (1 run / 2 s per student, per-IP cap), waits for a free slot
(max 8 concurrent, short queue), then hands the program to the executor. Every C/C++ program
is linked with a 4-line runtime that makes `stdout` unbuffered, so a `printf("Age? ")` prompt
appears *before* the program waits — essential for kids.

**Errors**: the server returns the raw compiler/interpreter output plus a structured error
(`kind`, `type`, `line`). The browser's rule engine (`frontend/src/explainer/explain.ts`,
about 150 rules for Python, C/C++, Java and JavaScript) picks a message id; the text comes from the i18n files, so explanations are
translated like the rest of the UI.

**Assignments**: "Check my work" sends the code to the backend, which runs it once per test
with the test input as stdin (Python prompts are hidden during grading), compares
normalised output, stores the submission and returns ✅/❌ per test. Secret tests never reveal
their input or expected output to students.

## Folder structure

```
kalam-compiler/
├── docker-compose.yml          # production: web + backend + piston + postgres + valkey
├── docker-compose.local.yml    # alternative: no Piston, local sandbox in the backend container
├── .env.example                # all settings, no secrets committed
├── LICENSES.md                 # generated from package metadata
├── frontend/
│   ├── Dockerfile, nginx.conf, nginx-headers.conf
│   ├── public/                 # favicon, manifest, sw.js (pyodide/ is copied in at install)
│   ├── scripts/copy-pyodide.mjs
│   ├── e2e/                    # Playwright: hello world ×3, input, errors, classroom, share
│   └── src/
│       ├── components/         # Home, EditorScreen, OutputPanel, TurtleCanvas, ErrorCard,
│       │                       # Login, Student/Teacher screens, Badges, Share…
│       ├── runners/            # Runner interface; pythonRunner + python/worker, serverRunner
│       ├── explainer/          # rule engine + 88 unit tests
│       ├── examples/           # python.ts, c.ts, cpp.ts (20 / 18 / 18 examples)
│       ├── i18n/locales/       # en.json, te.json, hi.json
│       └── lib/                # settings, storage, progress/badges, api, auth, router
├── backend/
│   ├── Dockerfile
│   ├── config/limits.yaml      # admin-tunable limits
│   ├── app/
│   │   ├── main.py, config.py, db.py, models.py, security.py, ratelimit.py
│   │   ├── runs.py             # WebSocket run endpoint, slots/queue, stats
│   │   ├── grader.py           # assignment auto-check
│   │   ├── executors/          # base.py, piston.py, local.py (+ kalam_shim/turtle.py)
│   │   ├── routers/            # auth, classes, assignments, misc (shares/progress/admin)
│   │   └── tools/piston_setup.py
│   └── tests/                  # 18 sandbox tests + 19 API tests
├── runner/README.md            # Piston configuration and hardening
├── scripts/                    # setup.sh, dev.sh, test.sh, licenses.py
└── docs/
```

## Data stored

| Where | What |
|---|---|
| Browser (localStorage) | code per language, named programs (`kalam:projects:<lang>`, `kalam:proj:<id>`, `kalam:current:<lang>`; up to 50 per language), settings, stars/badges, a random anonymous id for rate limiting |
| PostgreSQL | teachers (name, email, password hash), classes, students (**first name + PIN hash only**), assignments, submissions (code + results), shared programs |
| MySQL / SQLite (Node.js server, e.g. Hostinger) | the same classroom data, plus **own accounts** (`learners`: username, password hash, stars/badges JSON, created and last-login time) and **synced programs** (`programs`: owner, language, name, code — up to 50 per language per account, for own accounts and class students). No email, real name or age. |
| Valkey | rate-limit counters only (expire automatically) |
| Nowhere | IP addresses, analytics, tracking cookies |
