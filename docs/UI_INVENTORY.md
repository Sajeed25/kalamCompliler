# Kalam Compiler: functionality inventory (UI/UX upgrade baseline)

This is the list of everything that already worked before the UI/UX upgrade. It was taken by
reading the code, not from memory. Every item here must still work afterwards. The upgrade
changes **presentation only**. Runners, APIs, payloads, auth, storage keys and database
tables are untouched.

## Stack
- React 19 + TypeScript + Vite 8, Tailwind 4 (`@apply` components in `src/index.css`), i18next
  (en, te, hi, ur [RTL], kn, ta, mr).
- Editor: CodeMirror 6 (`src/components/CodeEditor.tsx`), language modes python / cpp / java / javascript.
- Blocks: Blockly 13 (zelos), its own Scratch-style screen (`BlocksScreen.tsx`).
- Node server: `server.mjs` + `server/api.mjs` (MySQL or SQLite via `server/db.mjs`).
  Python FastAPI backend (`backend/`) for Docker.

## Routes (hash router, `src/App.tsx`)
`#/` home · `#/code/<python|c|cpp|java|javascript>` editor (`?activity=`, `?code=` share) ·
`#/s/<slug>` shared program · `#/login` (`?as=signup`) · `#/badges` · `#/student` ·
`#/assignment/<id>` · `#/admin` · `#/challenges` · `#/challenge/<id>` · `#/quiz[/<id>]` ·
`#/robot/<n>` · `#/blocks` · `#/account` · `#/welcome` · `#/icons` · `#/cheatsheet/<lang>` ·
`#/certificates` · `#/teacher`, `#/teacher/class/<id>`, `#/teacher/assignment/new?class=`,
`#/teacher/assignment/<id>[/edit]` · `embed.html#lang=` (embed widget). Unknown routes go to home.

## Languages and engines (`src/languages.ts`, `src/runners/`)
| Language | Engine | Notes |
|---|---|---|
| Python | Pyodide in a worker | `input()` / `time.sleep` via SharedArrayBuffer + Atomics; turtle ops; "watch it run" trace |
| C, C++ | `AutoCRunner`: server (Piston / local sandbox) when `/api/config` says so, else clang in wasm | `kalam-config.json` `cRunner` overrides; download progress events |
| Java | in-browser JVM worker | download progress |
| JavaScript | in-browser worker | |
| Blocks | generates Python, runs on the Python runner | |

Runner protocol (`src/runners/types.ts`): `run(code, onEvent, opts)` → `RunResult {ok, stopped,
error{kind,type,message,line,column,raw}, timeMs, trace}`. Events: `status`, `stdout`,
`stderr`, `input-request`, `progress`, `turtle`. `sendInput(line)`, `stop()`, `preload()`.
The editor appends stdout/stderr/input/system segments in order. The raw compiler text is kept
in `error.raw`. The friendly explanation (`src/explainer`) is shown separately.

## Server API (`server/api.mjs`)
config, health · auth: teacher login/register, student login, class/:code, learner
register/login/password/delete, me · classes, students, assignments (+ start, submit,
submissions, export.csv), student/assignments · programs (sync) · progress · shares ·
admin (stats, teachers, invite-code, learner password). Bearer token from `kalam:session`.
A 401 clears the session.

## Browser storage keys
`kalam:code:<lang>` (unnamed program autosave) · project keys (`src/lib/projects.ts`) ·
`kalam:settings` (fontSize, theme, dyslexicFont, uiLang, fastTurtle) · `kalam:session` ·
`kalam:progress` · `kalam:blocks*` · `kalam:tour` · `kalam:client` · `kalam:synced`,
`kalam:sync-deletes` · `kalam:examples:cbse` · `kalam:cert*` · reload guards.
New in the upgrade: `kalam:layout` (editor/output split width only).

## Editor screen controls (all keep their handlers and test ids)
- Run (`run-button`) / Stop (`stop-button`). Ctrl/⌘+Enter anywhere and inside the editor.
- Watch it run, Python only (`step-button`) → StepPlayer (`step-player`, `step-next`, …).
- Clear output · Examples (`examples-button`) → ExamplesDialog · My programs
  (`projects-button`) → ProjectsDialog (keep / new / open / rename / delete) · Save = download
  with file-name dialog · Open file (size limit, language switch by extension) · Reset to example
  or starter · Share (`share-button`: link, QR, embed code) · Cheatsheet link (`cheatsheet-button`).
- Exam mode (`blockPaste`) hides Open / Share / Cheatsheet / Watch it run and blocks paste and drop.
- Autosave (400 ms debounce). Activity challenge card. Replace / shared-code confirm dialogs.
  Flash toast (`flash`).
- Output: status (`run-status`), text (`output-text`), stdin box (`program-input`), long-run hint
  with Stop, download progress, turtle canvas, ErrorCard (`error-simple`, raw "for experts",
  show line), compiler warnings, new badge toast, mascot.
- Phones and tablets: Code / Output tabs. Run switches to Output.

## Global controls
Header: logo → home, Badges, account link (`account-link`) / Log out (`logout`) or Sign up
(`signup-link`) / Log in (`login-link`), Settings (UI language `#ui-lang`, font size, theme,
dyslexic font, fast turtle, offline download `offline-button`, tour `tour-button`). Tour
modal. Modal = native `<dialog>`.

## Keyboard shortcuts
Ctrl/⌘+Enter run · Tab indents (`indentWithTab`) · CodeMirror default + history keymaps
(undo/redo, etc.) · close-brackets keymap · Escape closes dialogs and menus.
Added in the upgrade: Ctrl/⌘+F search and replace panel (CodeMirror search), F3 / Ctrl/⌘+G next match, Ctrl/⌘+S opens Save, Escape leaves the expanded editor.

## Breakpoints
Tailwind defaults. `lg` (1024px) switches the editor from tabs to a side-by-side layout. The e2e
suites run on desktop 1366×768 and Galaxy Tab S4 (`@tablet`).
