# Security & child safety

## Student code can't harm the server

| Threat | Protection | Tested |
|---|---|---|
| Infinite loop | CPU limit 5 s (`RLIMIT_CPU` / Piston `run_cpu_time`) + 15 s active wall time | ✅ `test_infinite_loop_hits_cpu_limit`, E2E |
| Huge output | Stopped after 64 KB | ✅ `test_output_limit` |
| Memory bomb | 128 MB address-space limit | ✅ `test_memory_limit` |
| Fork bomb | Max 16 processes (as `nobody`) | ✅ `test_fork_bomb_is_contained` |
| Network access (attacks, downloads) | Programs get an empty network namespace (local) / `PISTON_DISABLE_NETWORKING` | ✅ `test_no_network` |
| Reading server secrets | Programs and the **compiler** run as `nobody` with a clean environment; secrets live only in the backend's environment (unreadable to `nobody`) | ✅ `test_cannot_read_secrets_via_include` (`#include "/etc/shadow"` fails) |
| Filling the disk | 1 MB max file size; job folders deleted after each run; tmpfs in Docker | ✅ |
| Flooding the server | 1 run / 2 s per student, per-IP cap, max 8 concurrent runs + short queue; "busy" message beyond that | ✅ `test_ws_rate_limit` |
| Huge programs | 64 KB code limit | ✅ |
| Container escape | Piston: separate container, isolate sandbox, internal network only. Backend container: read-only root FS, all capabilities dropped, no-new-privileges | review |

**Piston vs local sandbox.** Piston adds a separate container with its own filesystem view
(isolate). Programs see only the job folder. In the local executor, programs run as `nobody`
in the backend container: they can **read** world-readable files in that container (the app
code, which is open anyway; never secrets) but can't write anything except their temp folder.
For public deployments use Piston.

## Accounts

* Students: first name + 4-digit PIN (Argon2-hashed). 8 wrong tries locks that student for 10 minutes.
  Teachers can reset PINs. No email, birthday or surname is ever asked for.
* Teachers: email + password (Argon2), login rate limiting, sign-up only with the school invite code.
* Own accounts (Node.js server): username (3–20 of `a-z 0-9 . _ -`) + password (≥ 6 characters, not the username), scrypt-hashed. Nothing else is asked for: the sign-up form tells kids not to use their full name. Sign-up is limited to 20 per hour per IP and login to 8 tries per 10 minutes per username. A wrong current password when changing it or deleting the account returns 403 (it doesn't log the learner out). **Delete account** removes the account and every program in it at once. There is no email reset: a school admin sets a new password (Admin → *Reset an own-account password*). `KALAM_LEARNER_SIGNUP=false` turns sign-up off; existing accounts keep working.
* Each account (own account or class student) can read and change only its own programs and progress. Logging out uploads the latest changes, then removes the account's programs, stars and badges from the browser, for shared lab computers.
* Sessions: signed JWT (HS256, `KALAM_SECRET_KEY`), 12 h for students, 7 days for teachers, 30 days for own accounts.
* A teacher sees only their own classes. A student sees only their own class's assignments,
  and never the input/expected output of secret tests.

## Child safety & privacy

* No ads, analytics, trackers, third-party scripts, fonts or iframes. A strict
  Content-Security-Policy (`default-src 'self'`) enforces this in the browser. Only the two Java
  worker scripts (`/assets/java*.worker-*.js`) and the JavaScript runner worker
  (`/assets/js-run.worker-*.js`) are also allowed `'unsafe-eval'`: TeaVM's JavaScript glue builds
  small functions with `new Function()`, and the JavaScript runner evaluates the student's
  program. A dedicated worker follows the CSP sent with its own script, so the page and every
  other script stay without eval. The JavaScript worker is a fresh, isolated worker per run with
  no access to the page, cookies or storage; it is ended when the program finishes or is stopped.
* Only the embed widget (`/embed.html`) may be shown inside other websites
  (`frame-ancestors *`); every other page sends `frame-ancestors 'none'`. The widget has no
  login, no saved data and no buttons that change anything, so framing it can't be abused.
* No IP address logging (nginx `access_log off`, uvicorn `--no-access-log`).
* No leaderboards or comparisons between students; badges are private.
* Shared programs are read-only links with unguessable 10-character ids. The share dialog
  tells kids not to put personal information in code.
* No AI services: student code never leaves the school's server or the student's browser.

## Reporting a problem

Email Robokalam's technical contact (set this in the footer and here before launch).
