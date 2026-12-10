# Kalam Compiler

A friendly online code editor for **Python, C, C++, Java and JavaScript**, built for students from Grade 3 upward.
A free online compiler for **learners everywhere**, by **Robokalam**: for school coding labs, training centres and home. **Zero ads, zero distractions.** Made with ❤️ in Hyderabad, India.

* Pick a language, press **▶ Run**. No sign-up.
* **Blocks** is the first language on the home page: snap blocks together (Blockly), no typing, then see and run the Python they make.
* **Kalam's own 3D icons** in Robokalam colours (hand-drawn SVG, no icon fonts or stock images); see them all at `#/icons`.
* **Python runs inside the browser** (Pyodide/WebAssembly): instant, works offline after the first visit, supports `input()` and `turtle`.
* **C and C++ run on the server** in a sandbox (Piston), **or entirely in the browser** (Clang → WebAssembly) when there is no backend, e.g. on Node.js/static web hosting. Input is typed right inside the output screen either way.
* **Java runs entirely in the browser** (OpenJDK `javac` + TeaVM → WebAssembly, about 4 MB downloaded once): no Java server is needed on any host. `Scanner` input, friendly explanations of `javac` errors and exceptions with the student's line number. Limits: no files, network or `System.setIn`; a wrong cast doesn't throw `ClassCastException`.
* **JavaScript runs in the browser** too, in its own sandboxed worker: `console.log` prints like the browser console, `prompt()` asks a question inside the output screen, and errors (including Python habits like `def` or `print`) are explained with the line number.
* **Errors explained like a teacher would**: *"Oops! The computer doesn't know the word 'pritn'. Did you mean 'print'? 🔍"*, with the line highlighted. The full compiler error is one click away.
* **Robokalam look**: brand colours (navy, sky blue, light green, orange), the Robokalam logo and wordmark-style headings, light and dark themes.
* **Activities**: ready-made projects (turtle art, games, patterns, robots, calculators), each with a small challenge.
* **English, Telugu, Hindi, Urdu, Kannada, Tamil and Marathi** interface (Urdu right-to-left, with code kept left-to-right). 119 graded examples across 3 levels, including **21 CBSE Computer Science (083) Python programs** for Classes 11–12, grouped by chapter. Stars and badges, no leaderboards.
* **Learn and play** (no server needed): 28 self-checking **challenges** with secret tests, **"What will it print?"** quizzes by CBSE chapter, a **robot maze** (8 levels of Python), **block coding** (Blockly → Python, with turtle blocks), **"Watch it run"** (step through Python line by line and see variables), and printable **certificates**.
* **My programs**: keep many named programs per language in the browser (open, rename, delete), next to the unnamed one that is always autosaved.
* **Cheatsheets**: one printable A4 page per language with the same 10 topics (print, variables, input, maths, if, loops, lists, strings, functions, comments), section titles in every interface language, and ▶ Try it on every box.
* **Share by link or QR code** — the program is packed into the link itself, so sharing works even without a server.
* **Embed widget** for school websites and LMS pages: the share dialog gives an `<iframe>` code; visitors run the program right there and can open it in Kalam Compiler. Only `embed.html` may be framed by other sites.
* **Read errors aloud** 🔊, a **welcome tour**, and **"Prepare this computer for offline"** (downloads Python, the C/C++ compiler and Java once, for labs with poor internet).
* **Own account** (optional, on the Node.js/MySQL server): anyone can sign up with just a **username and password** — no email, real name or age. Named programs, stars and badges are saved to the account and come back on any computer; logging out clears them from a shared lab computer. Change password and delete account from the 👤 account page; a school admin resets forgotten passwords.
* **Classrooms** (optional, runs on the Hostinger Node.js plan with MySQL): class code + name + 4-digit PIN for students, auto-checked assignments, exam mode, a teacher dashboard with class report, CSV export.
* No ads, no trackers, no third-party requests. Everything is self-hosted.

## Run it on your computer (4 commands)

Needs Python 3.11+, Node 20+, and `gcc`/`g++` (for C/C++).

```bash
git clone <this repo> kalam-compiler && cd kalam-compiler
```

```bash
./scripts/setup.sh
```

```bash
./scripts/dev.sh
```

Open http://localhost:5173. Teacher sign-up code in development: `DEV-INVITE`.

Run every test (backend, explainer, end-to-end in a real browser):

```bash
./scripts/test.sh
```

## Deploy on a server (Docker)

```bash
cp .env.example .env      # then edit the CHANGE-ME values
```

```bash
docker compose up -d --build
```

```bash
docker compose exec backend python -m app.tools.piston_setup   # once: installs gcc + python into Piston
```

**Hostinger Web apps (Node.js) or any static host?** Build command `npm run build`, start command `npm start`.
Python, C/C++ and Java then run in the browser. See [docs/HOSTINGER.md](docs/HOSTINGER.md). Classes/assignments need the Docker backend below.

The site is on port 80. Put HTTPS in front of it (Caddy, Traefik or nginx with Let's Encrypt).
Full guide, sizing and scaling: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
No access to `ghcr.io`? Use the single-container sandbox: `docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build`.

## Tuning limits without code changes

Edit [`backend/config/limits.yaml`](backend/config/limits.yaml) (CPU time, memory, output size,
runs per student, queue size…) and run `docker compose restart backend`.

## How to…

| Task | Where |
|---|---|
| Add a new example | [docs/EXTENDING.md#add-an-example](docs/EXTENDING.md#add-an-example) |
| Add a new UI language (e.g. Bengali) | [docs/EXTENDING.md#add-a-ui-language](docs/EXTENDING.md#add-a-ui-language) |
| Add a new programming language (e.g. Java) | [docs/EXTENDING.md#add-a-programming-language](docs/EXTENDING.md#add-a-programming-language) |
| Add a kid-friendly error rule | [docs/EXTENDING.md#add-an-error-explanation](docs/EXTENDING.md#add-an-error-explanation) |
| Add a home-page activity | [docs/EXTENDING.md#add-an-activity](docs/EXTENDING.md#add-an-activity) |
| Add a challenge, quiz question or robot level | `frontend/src/learn/*.ts` (each file explains how; `npx vitest run src/learn` checks the answers with real Python/gcc) |
| Understand the design | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/DECISIONS.md](docs/DECISIONS.md) |
| Security model | [docs/SECURITY.md](docs/SECURITY.md) |
| Teachers: using classes and assignments | [docs/TEACHER_GUIDE.md](docs/TEACHER_GUIDE.md) |
| What was built in each phase, test results | [docs/PHASES.md](docs/PHASES.md) |

## Project layout

```
frontend/   React + TypeScript + Vite + Tailwind, CodeMirror 6, Pyodide worker, i18n, PWA
backend/    FastAPI: run WebSocket, auth, classes, assignments + grader, shares
runner/     Piston notes and setup
docs/       Architecture, decisions, deployment, security, extending, teacher guide
scripts/    setup / dev / test / licence report
```

Licences of every dependency: [LICENSES.md](LICENSES.md).
