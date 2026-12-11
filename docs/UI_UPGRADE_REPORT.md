# UI/UX upgrade: regression test report

Branch `feature/ui-upgrade`, built on `feature/blocks-sprite` (PR 12). Baseline inventory:
[`UI_INVENTORY.md`](UI_INVENTORY.md).

## What changed (presentation only)
- **Design system** (`src/index.css`): new tokens for surfaces, borders, radius, shadows, success,
  error and warning. Robokalam-blue primary actions, green Run, red Stop. The dark theme is now
  deep charcoal instead of navy. 1px borders instead of 2–3px. Denser controls with a mouse,
  44px targets on touch. New primitives: `btn-ghost`, `btn-compact`, `btn-icon`, `kbd`, `tab`,
  `count-badge`, `panel`, `menu`, `rail-item`, `segmented`, `split-handle`. All existing class
  names still work, so every page picks the new look up.
- **Line icons** (`UiIcon.tsx`): drawn for Kalam. No icon library added.
- **Header**: logo, "Kalam Compiler / Powered by Robokalam", a quick language picker, a
  dark-mode toggle, help (starts the existing tour), Badges, account / log in, Settings. Phones
  get one compact row of icon buttons with screen-reader labels.
- **Editor workspace**:
  - Desktop side rail with My programs, Examples, Open, Save and Cheatsheet. On phones and
    tablets these sit in a "More" menu.
  - Toolbar: Run/Stop with a Ctrl↵ hint, Watch it run, Reset, Share.
  - Editor header: file name, Find and replace (CodeMirror's own search panel), Copy code,
    Expand editor.
  - Status bar: autosave, line and column, indent, language.
  - Draggable and keyboard-resizable split, remembered in `kalam:layout`.
  - Phones: segmented Code / Output switch.
- **Output console**: Console / Problems / Run details tabs.
  - Console is the same stream, stdin box, turtle, friendly error card and badges as before.
    Every Run and every input request brings it to the front.
  - Problems shows the compiler's original message (`error.raw`), stderr and warnings,
    unmodified.
  - Run details shows status, language, time, output size, lines typed and problem type.
  - Copy output and Clear sit in the console header.
  - The embed widget and Blocks use a simple console with no tabs.
- **New shortcuts**: Ctrl/⌘+F find and replace, Ctrl/⌘+S opens Save, Escape leaves the
  expanded editor. All existing shortcuts are unchanged.
- **One dependency**: `@codemirror/search` 6.7.3. This is CodeMirror's own package for the
  editor already in use. It loads with the editor chunk, not the home page.

## Not changed
Runners and the run protocol, `/api/*` endpoints, payloads and responses, authentication, the
database schema, storage keys (one new key, `kalam:layout`, for the panel split), the language
list, routes, test ids, and the friendly-explanation text.

## The 20 checks (all executed against the real app and real compilers)
| # | Check | How it was verified | Result |
|---|---|---|---|
| 1 | App loads | e2e (all suites) + screenshots, desktop/tablet/phone | ✅ |
| 2 | Routes | e2e visits home, code/*, blocks, login, badges, cheatsheet, quiz, robot, challenges, teacher, student, share, embed | ✅ |
| 3 | Auth | classroom.spec (teacher register, class, student PIN login, log out), hosting.spec on the Node server | ✅ |
| 4 | Language select | hello.spec Hello World in Python, C, C++, Java, JS (desktop + tablet) | ✅ |
| 5 | Editor input | every spec types into CodeMirror | ✅ |
| 6 | Syntax highlighting | screenshots light/dark; brand.test contrast for every syntax colour | ✅ |
| 7 | Run uses the original compiler | Pyodide, clang (server and wasm), Java and JS runners in e2e | ✅ |
| 8 | Correct output | exact `output-text` assertions | ✅ |
| 9 | Compile errors | C/Java compile-error specs; friendly card + raw text | ✅ |
| 10 | Runtime errors | Python NameError; Problems tab shows the original traceback | ✅ |
| 11 | stdin | Python `input()`, C `scanf`, C++ `cin`, Java Scanner | ✅ |
| 12 | Save | Save dialog → download; Ctrl+S opens it | ✅ |
| 13 | File operations | My programs: keep / new / open / rename / delete (projects.spec), Open file input wired | ✅ |
| 14 | Copy / download | Copy code checked against the clipboard; Copy output; Save download | ✅ |
| 15 | Shortcuts | Ctrl+Enter (existing tests), Ctrl+F, Ctrl+S, Escape, split arrow keys | ✅ |
| 16 | Theme switching | header toggle + Settings; dark screenshots | ✅ |
| 17 | Mobile nav | tablet project: More menu opens Examples; Code/Output switch; phone screenshots | ✅ |
| 18 | Responsive | 1440, 1366, Galaxy Tab S4, Pixel 7, iPhone 13; no sideways scroll (asserted) | ✅ |
| 19 | No console errors | collected on every screenshot page: none apart from the expected `/api/config` 404 when no database is configured (same on the baseline) | ✅ |
| 20 | No broken requests | same as above; every runner request succeeded | ✅ |

## Suite results (final build)
- TypeScript `tsc -b`: clean
- Unit (vitest): **358 / 358**
- Node server API tests: **18 / 18**
- Python backend (pytest): **37 / 37**
- e2e, main (FastAPI + built app): **53 passed**, 1 skipped (the tablet-only test on the desktop
  project). That is the 49 existing tests unchanged plus 4 new ones in `workspace.spec.ts`.
- e2e, Node server: **6 / 6**
- Production build (`vite build`): OK

## Deploy and rollback
1. Merge PR 12 first, then this PR.
2. On Hostinger, redeploy (build `npm run build`, entry `frontend/server.mjs`). No new
   environment variables and no database change.
3. Check `/api/health` and run one program per language.
4. Rollback: revert the squash commit on `main` and redeploy. Nothing on the server or in the
   database depends on this change. A stray `kalam:layout` key in a browser is harmless.

## Known limits
- The CodeMirror search panel's own labels (Find, next, replace…) are in English in every UI
  language.
- There is no code formatter. None existed before and one isn't added, so no Format button is
  shown.
