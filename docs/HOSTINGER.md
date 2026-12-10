# Deploying on Hostinger

## Which Hostinger plan does what

| Plan | Python | C / C++ | Logins, classes, assignments, sharing |
|---|---|---|---|
| **Web apps (Node.js)**, e.g. Business / Cloud "Web apps" | ✅ in the browser | ✅ **in the browser** (Clang → WebAssembly) | ❌ needs a backend: add a VPS (see the end of this guide) |
| Web hosting (static files in `public_html`) | ✅ | ✅ in the browser | ❌ |
| **VPS** (KVM, Docker) | ✅ | ✅ on the server (Piston) | ✅ |

Hostinger's Node.js web apps can't run Docker, Python services or inbound WebSockets
([Hostinger's limits](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/)),
so the Kalam backend can't run there. That's fine for coding: **Python and C/C++ both run inside
the student's browser**. The C/C++ compiler (about 27 MB) downloads the first time a device runs C
or C++, then it is cached and also works offline.

## Hostinger Web apps (Node.js) — your current plan

In hPanel → **Websites → Add website → Node.js web app** (or the existing app's **Settings**):

| Setting | Value |
|---|---|
| Source | GitHub repo `Sajeed25/kalamCompliler`, branch `main` (or upload a zip of the repo) |
| Framework | **Other** (or "Express") |
| Root directory | `/` (the repository root) |
| Node.js version | **20** or newer |
| Build command | `npm run build` |
| Start command / entry file | `npm start` (entry file: `frontend/server.mjs`) |
| Output directory | leave empty: `frontend/server.mjs` serves `frontend/dist` itself |

Then **Deploy**. Each push to GitHub redeploys (if auto-deploy is on). The build installs
packages, copies Python and the C/C++ compiler into the site, and builds the app. It takes about
1–2 minutes.

`frontend/server.mjs` is a tiny web server with no dependencies. It sends the headers the app
needs (COOP/COEP for typed input, the right file types, gzip and caching). Without a database
it answers `/api/*` with "no backend" and the site is a pure code runner; with one (below) it also
runs classes, logins and assignments.

### Check it works

1. Open `https://compile.robokalam.com/#/code/c`, press **▶ Run**. The first time, a bar shows
   "Getting the C/C++ compiler ready… only the first time". Then *Hello, World!* appears.
2. Try a program with `scanf`/`cin`: the input box appears inside the output screen.
3. Open the same page on a second device to check the download also works on school internet.
4. Open `https://compile.robokalam.com/api/health`. It should show `"server":"kalam-node"` and
   `"database":"connected"`. If the page is Hostinger's *This Page Does Not Exist*, the Node.js
   server is not running (see Troubleshooting). The same check is built into the site: **Log in →
   "For the website admin: setup check"**, which tells you in plain words what is missing.

## If you uploaded files instead (static / `public_html`)

Upload the contents of `frontend/dist/` (or the ready-made `kalam-website.zip`). Delete old files
first, keep the hidden `.htaccess`, then **Clear cache** in hPanel and press Ctrl+Shift+R.

## Turning on classes, PIN logins, assignments and the teacher dashboard (same plan)

The classroom features run inside the same Node.js web app. They only need a MySQL database,
which your Hostinger plan includes. Programs (and assignment checks) still run in each student's
browser, so the server stays light.

1. hPanel → **Databases → MySQL Databases** → create a database and a user. Note the
   database name, user name, password and host (usually `localhost`).
2. Tell the app where the database is, in **one** of two ways:
   - hPanel → your Node.js app → **Settings → Environment variables** → add
     `KALAM_DATABASE_URL` = `mysql://USER:PASSWORD@localhost:3306/DATABASE`
   - or, if there is no environment-variable setting, create a file named `kalam.env` in the
     app's root folder (File Manager) with this one line:
     `KALAM_DATABASE_URL=mysql://USER:PASSWORD@localhost:3306/DATABASE`

   If the password has special characters (`@ : / # ?`), write them encoded (`@` → `%40`,
   `#` → `%23`, `:` → `%3A`, `/` → `%2F`, `?` → `%3F`).
3. **Redeploy / restart** the app. The tables are created automatically.
4. Open `https://compile.robokalam.com/#/login`. The page says **First-time setup**: the first
   teacher who signs up becomes the **admin**. Do this yourself straight away.
5. As admin (**Admin** in the top bar) you can add teachers yourself, or set a **teacher invite
   code** so teachers can sign up on their own. With no invite code, only you can add teachers.

Then, as a teacher: **Classes → New class** gives a class code; add students (each gets a 4-digit
PIN, printable as login cards); create **assignments** with test cases (hidden ones too), an
optional **exam mode** (time limit, paste blocked); see each student's work, the class
**Report**, and **Download CSV**.

Optional settings (same place as `KALAM_DATABASE_URL`):

| Name | What it does |
|---|---|
| `KALAM_SECRET_KEY` | Signs logins. Made automatically and stored in the database if not set. |
| `KALAM_ADMIN_EMAIL`, `KALAM_ADMIN_PASSWORD` | Creates this admin on start (instead of first sign-up). |
| `KALAM_TEACHER_INVITE_CODE` | Starting invite code (the admin can change it in the app). |
| `KALAM_LEARNER_SIGNUP` | `false` turns off sign-up for **own accounts** (username + password). Default: on. The two new tables (`learners`, `programs`) are created automatically on start. |

If the database can't be reached, the site still works for coding; the log says
`Classroom features OFF` with the reason.

## Troubleshooting

| What you see | Fix |
|---|---|
| Blank page | Redeploy the latest version (fixed). Any error now shows a friendly screen with a Reload button. |
| "Getting the C/C++ compiler ready" never finishes | The device's internet blocked a 27 MB download. Try again on a better connection; after one success it's cached. Check `https://compile.robokalam.com/clang/llvm.core.wasm.kgz` downloads. |
| "The C/C++ compiler couldn't be downloaded" | Same as above; or the build didn't create `frontend/dist/clang/`. Check the build log for `[copy-runtimes]`. |
| Typing answers says "reload the page" | Press Ctrl+Shift+R once. If it persists, the site isn't sending COOP/COEP headers: make sure the start command is `npm start` (our server), not a generic static host. |
| `/api/health` says `"database":"error"` with a code such as `ER_ACCESS_DENIED_ERROR` or `ECONNREFUSED` | `KALAM_DATABASE_URL` is wrong: check the user, password, database name and use `localhost:3306` (hPanel → Databases → MySQL). Special characters in the password must be URL-encoded (`@` → `%40`). The server retries every 30 seconds, so a later fix needs no redeploy, but a changed variable does. |
| Build fails or the site never starts | Choose **Node.js 22** (20.19 at minimum) in the app settings: the build tool needs it. |
| `https://compile.robokalam.com/api/config` shows Hostinger's *This Page Does Not Exist* page, and there is no **Log in** button | The site is being served as **plain files**, so `frontend/server.mjs` (logins, database) never runs. In hPanel open the Node.js app → **Settings / Deployments → settings**: Framework **Express** (or **Other**), Root directory `/`, Build command `npm run build`, Entry file `frontend/server.mjs` (start command `npm start`), Output directory **empty**, then **Redeploy**. Old files in `public_html` (from an earlier upload) can also hide the app: remove them. When it works, `/api/config` shows text starting with `{"accounts_enabled":true`. |
| No **Log in** button | `KALAM_DATABASE_URL` isn't set or the database can't be reached: check the app log for `Classroom features OFF`. |
| Forgot the admin password | Set `KALAM_ADMIN_EMAIL` and `KALAM_ADMIN_PASSWORD` and restart: that account is created (or its password reset) and made admin. Remove the two settings afterwards. |
| C/C++ say "server isn't set up" | `kalam-config.json` has `"cRunner": "server"` or an `apiBase` that's down. Use `"cRunner": "auto"`. |

Test the live site end-to-end from any computer with Node:

```bash
cd frontend && npm ci && KALAM_URL=https://compile.robokalam.com npx playwright test -c playwright.deployed.config.ts e2e/hello.spec.ts e2e/browser-compiler.spec.ts
```

Sources: [Hostinger Node.js limits](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/),
[How to add a Node.js web app](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/).
