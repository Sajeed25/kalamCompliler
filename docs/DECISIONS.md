# Decisions

You asked me to list decisions needing your input, then you told me to go ahead
without waiting. These are the choices I made. Each one is easy to change. **Items marked ❓
need someone at Robokalam to confirm.**

## Changes from the requested stack

| Spec said | I did | Why |
|---|---|---|
| Monaco on desktop + CodeMirror 6 on mobile | **CodeMirror 6 everywhere** | Monaco is 3–5 MB and doesn't officially support phones or tablets. CodeMirror is about 10× smaller, works with touch, and loads quickly on slow school internet and old PCs. With one editor we only need one copy of the error-line highlighting, theme, font and accessibility code. Autocomplete, multi-cursor and similar Monaco features don't matter much for Grade 3–12 students. To bring Monaco back later, swap `CodeEditor.tsx`: it is the only file that knows which editor is used. |
| Redis | **Valkey 8** (a drop-in Redis fork) | Redis ≥ 7.4 moved to RSAL/SSPL, and later AGPL, licences. Valkey is BSD and uses the same protocol and client library. |
| "Piston in Docker" only | **Piston (default) + a local sandbox executor** | Piston stays the production default. The local executor (gcc inside the backend container, each program dropped to `nobody`, no network, rlimits) is useful for development, CI, small single-school servers, and networks that block `ghcr.io`. It is also how I tested C/C++ end-to-end, because this build machine couldn't download Piston. Switch with `KALAM_EXECUTOR`. |
| C/C++ only on the server | **Server when available, otherwise compiled in the browser** (YoWASP Clang 22 → WebAssembly) | Node.js/static hosting such as Hostinger Web apps can't run Docker or the backend. Compiling in the browser costs the server nothing and works offline; the trade-off is a one-time ~27 MB download per device and slower C++ compiles (~2–3 s) on old PCs. Assignments are still graded on the server. |
| Java | **Compiled and run in the browser** (OpenJDK `javac` + TeaVM → WebAssembly, `@live-codes/java-wasm`) | Works on every host, including Hostinger Node.js web apps, and offline; ~4 MB once per device; compile + run ~1–3 s. A server JDK would need Docker and ~0.5 s of CPU per run. Trade-offs: no `ClassCastException` (TeaVM can't turn strict casts on here), no files/network. Classroom assignments in Java are graded by the Node.js server (as for C/C++ there); the Python backend doesn't accept Java assignments yet. |
| Python run in the browser | Same, plus **graded Python runs on the server** | Assignment checks must be trustworthy. If Python were graded in the browser, a student could fake the result. |

## Product decisions

| Decision | Choice | Alternatives |
|---|---|---|
| Layout on 1366×768 | Editor **left**, output **right**; on screens < 1024 px they stack, with **Code / Output** tabs | Output always below. The spec said "below the editor" and also "stack vertically on small screens". Side-by-side gives more room on wide school screens. |
| 💾 Save | Asks for a file name, then downloads `name.py/.c/.cpp`. Code also **autosaves** in the browser all the time. | Save-to-account (needs login) |
| 🧹 Clear | Clears the **output** screen (not the code) | |
| Input for C/C++ | Real interactive stdin over a WebSocket. With the local executor the server detects when the program is waiting (via `/proc/<pid>/syscall`) and shows the box at that moment. With Piston, which can't detect this, the box stays open while the program runs. | Asking for all input before running (worse for kids) |
| Time limit | **CPU** time 5 s, plus 15 s of "active" wall time. **Time spent waiting for the student to type doesn't count** (up to 5 min). | Plain 5 s wall clock would kill programs while a child types their name |
| Rate limit "1 run / 2 s per user" | Per **browser** (anonymous random id) or per logged-in student, plus a generous per-IP cap (240/min) | Per IP alone would block a whole school lab behind one router |
| Student login | Class code → **tap your name** → 4-digit PIN on a big keypad. 8 wrong PINs → 10-minute lock. PINs are hashed (Argon2) and shown to the teacher only once, on printable cards; "New PIN" anytime. | Typing names (spelling problems for young kids) |
| Teacher accounts | Sign-up with a **school invite code** (`KALAM_TEACHER_INVITE_CODE`), or the admin creates them. The first admin comes from `.env`. | Open sign-up |
| Stars | ⭐ for running an example, ⭐⭐ for changing it and running it again. Level badges when every example in a level has ≥ 1 star. Stored locally, synced when a student logs in. **No leaderboards.** | |
| Sharing | Anyone can create a read-only link (rate limited, 64 KB max). The share dialog warns kids not to put personal details in code. | Logged-in only — could be switched with `KALAM_SHARE_ENABLED=false` |
| Offline | Service worker caches the app and Pyodide after first use → Python works offline; C/C++ need the server | |
| Fonts | All self-hosted (no Google Fonts requests). Default Atkinson Hyperlegible (designed for readability); OpenDyslexic option; Noto Sans Telugu/Devanagari | |
| Mascot | "Kalam", an original friendly robot drawn in SVG in Robokalam colours (no copyrighted characters) | ❓ Replace with Robokalam's own artwork when available |
| Look & feel | Robokalam brand: logo in the header, navy `#024067`, sky blue `#01BCE1`, light green `#98BD3A`, orange `#F9A912`; headings in **Marcellus** (OFL), the closest open font to the ROBOKALAM wordmark; body text stays in Atkinson Hyperlegible for young readers. Run = green, Stop = orange, C = sky, C++ = orange, Python = green. All text/background pairs pass WCAG AA (tested). | |
| JavaScript | Runs in a fresh browser worker per run, not on a server. `prompt()` asks inside the output screen (like `input()` in Python), so programs read like textbook JavaScript; no DOM (`document`) — the explainer says so. | Node.js on the server (needs a sandbox) |
| Own accounts | Open sign-up with **username + password only** (no email, real name or age, so nothing to protect beyond the code itself). Forgotten passwords are reset by a school admin, since there is no email. Named programs, stars and badges sync to the account; the unnamed program stays in the browser. Programs made before logging in are added to whichever account logs in on that browser. Implemented on the **Node.js server** (Hostinger) only; the Docker/FastAPI backend doesn't offer it yet, and the sign-up tab hides itself there. | Email sign-up with verification (collects children's emails); teacher-made accounts only |
| First visit and sign-up | Home shows *Free · Zero ads · Zero distractions · Safe for kids*, and a **Sign up free** banner when own accounts are on. Sign-up suggests a fun anonymous username (🎲 brave.panda42), shows live checks, and never asks for email, phone or real name. Then three **welcome steps**: pick a buddy avatar, pick where to start (Blocks and Python marked as great first steps), see how it works. Home and the account page show **Your first steps** (run, change, keep, fix, robot maze, challenge), worked out from the learner's own progress. Avatar and start choice are stored with the account's progress (server keeps only known values). | A long questionnaire (age, school, goals) |
| Icons | One set of original 3D-style SVG icons (`src/components/Icon.tsx`): gradient face, darker extrusion, gloss and ground shadow, in Robokalam navy, sky, green and orange (plus red and yellow accents). Used in the header, home, login, welcome steps, first steps and language headings. Learners' avatars stay as emoji. | Emoji everywhere (look different on every device) |
| Blocks | Shown as a language card (first, marked *Great first step*) instead of only under *Learn and play*. | |
| Facilitator | Teachers, trainers and tutors are all called **Facilitator** in the interface (the code and API still say `teacher`). Kid-facing help still says "ask your teacher". | |
| Saved programs | Kept in the browser, up to 50 per language; with an own account or a class login they are also saved to the server and appear on every computer. up to 50 per language, The unnamed program is always autosaved locally. Opening an activity or a shared link switches to the unnamed program, so a saved one is never overwritten. | Server storage (needs accounts for everyone) |
| Cheatsheets | Same 10 topics for every language so students can compare; code stays in English, section titles are translated. Every snippet is run by the unit tests with the real compilers. | |
| Embed widget | A separate small page (`embed.html`) is the only thing other sites may frame. No accounts or saving inside it. Typing input needs cross-origin isolation, which a frame on a school site can't have, so it links to the full compiler instead. | Allowing the whole app in frames (clickjacking risk for teacher pages) |
| No AI | No AI features anywhere in the product: everything is written, rule-based code (the error explainer is a hand-written rule list). | |
| Urdu | Right-to-left interface in **Noto Nastaliq Urdu** (traditional Urdu style used in Urdu-medium schools). Code, output and file names stay left-to-right. | ❓ Review by an Urdu-medium teacher, like Telugu/Hindi |
| CBSE | Python programs mapped to CBSE Computer Science (083) Class 11 (Computational Thinking and Programming-1) and Class 12 (…-2) chapters, written like practical-file programs. C/C++ examples are not tagged: CBSE moved Computer Science to Python. | ❓ A CS teacher should confirm the chapter mapping against the current year's official syllabus PDF (cbseacademic.nic.in), which couldn't be opened from the build machine |

- **Blocks look like Scratch 3.** Learners who know Scratch should feel at home: Blockly's *zelos*
  renderer (rounded Scratch-like blocks), Scratch's category colours, round category dots, a
  "when green flag clicked" start block, a green flag and red stop button and a stage beside the
  workspace. Only Blockly (Apache-2.0) code is used; no Scratch code, artwork, names or logos are
  copied, and the flag icon is drawn for this project. Only blocks under the start block (and
  "My Blocks" definitions) run, as in Scratch.
- **Blocks have a stage character (Robo) instead of a Scratch sprite.** Robo, a rocket and a ball
  are drawn in code for this project (`frontend/src/lib/characters.ts`). They run on our browser
  `turtle` module with a few extras (`say`, `think`, `glide`, `next_costume`, `set_size`, `bounce`,
  `backdrop`). A turtle created with a character shape waits while it moves, so speech, waits and
  glides stay in step with the stage, and its pen starts up as in Scratch. A *forever* loop pauses
  1/30 s each time round, like a Scratch frame, so animations are smooth and Stop always works.
  Characters (Robo, Dino, Fish, Butterfly, Rocket, Ball), backdrops, sound effects and notes
  (Web Audio, `frontend/src/lib/stageSound.ts`) and confetti are all generated in code, so there are
  no image or sound files to license or download. "Project ideas" are plain block workspaces
  (`frontend/src/lib/blockProjects.ts`).
- **Log in and Sign up are always in the header.** If the server has no database yet, the login
  page shows a friendly "accounts are almost ready" card for learners plus a setup check for the
  admin (`/api/health`), instead of hiding the buttons.

## Needs confirmation ❓

1. **Telugu and Hindi texts** were machine-written during development. They're careful and consistent, but
   **a native-speaking teacher must review them** before students see them, especially the
   error explanations (`frontend/src/i18n/locales/te.json`, `hi.json`). The unit tests already
   check that every message exists and keeps the same `{{placeholders}}`.
2. **Domain + HTTPS**: which domain (e.g. `code.robokalam.com`)? HTTPS is needed for the
   service worker and recommended for passwords.
3. **Server size**: I suggest 4 vCPU / 8 GB RAM for ~200 simultaneous students
   (Python costs the server nothing; C/C++ compiles take ~0.3–1 s CPU each). See DEPLOYMENT.md.
4. **Data retention**: how long to keep submissions and shared programs? (Nothing is deleted
   automatically today.)
5. **Mascot artwork and brand colours** (I used a blue/green palette).
6. **Repository**: this work is in the session's container and in a zip file; tell me where to
   push (GitHub org/repo name).
