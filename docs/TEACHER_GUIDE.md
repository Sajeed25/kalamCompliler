# Teacher guide

Students never need an account for free coding. Classes are only for assignments and
saving stars across devices.

In Kalam Compiler, teachers, trainers and tutors are called **facilitators**: on the login page choose **🧑‍🏫 Facilitator**.

## 1. Create your account
🔑 **Log in → I'm a teacher → New teacher? Create an account**. You need the *school invite
code* from your Kalam admin.

## 2. Create a class
On your dashboard, type a class name (e.g. *Grade 5 – A*) and press **Create**. You get a
6-letter **class code** like `K7M2QP`. Write it on the board.

## 3. Add students and print PIN cards
**Students → Add students**: type first names, one per line → **Add and make PINs**.
A sheet of PIN cards appears. **Print it now**: PINs are shown only once. If a student
forgets theirs, press **New PIN** next to their name.

Students log in with: class code → tap their name → type their 4 digits.

## 4. Make an assignment
**Assignments → New assignment**:
* Title, instructions, language, optional starter code (or *Copy from an example*).
* **Tests**: for each test, what the student's program will read (one answer per line), and the
  exact output you expect. Tick **secret** to hide a test's details from students.
* **Check**: *must match exactly* (spaces at line ends and blank lines at the end are ignored)
  or *must contain the expected text*.
  * Python: the text of `input("...")` prompts is **not** printed during checks, so expect only real output.
  * C/C++: `printf("Enter a number: ")` prompts **are** part of the output. Include them in the
    expected output, or choose *must contain*.
* Press **Try tests on the starter code** to check your tests before saving.

## 5. Watch progress
**Submissions** shows each student: ✅ all passed / 🟡 some passed / — not tried, the number
of tries and the time. It refreshes every 20 s during class. **View code** shows the code they
last submitted. **Download CSV** exports the table.

## Block coding with Robo

Open **Blocks** on the home page. The stage has a character, **Robo** (a friendly robot drawn for
Kalam), so learners can make stories, animations and games like in Scratch:

- **Motion:** move, turn, go to x/y, glide, point in a direction, change x or y, *if on edge, bounce*.
  The stage runs from x = -300 to 300 and y = -300 to 300; move the mouse over the stage to see x and y.
- **Looks:** say or think (speech bubbles), switch costume (Robo standing, waving or jumping, Dino,
  Fish, Butterfly, Rocket, Ball; most have two poses for "next costume" animations), size,
  colour and ghost effects, show/hide, *celebrate* (confetti), and backdrops (Plain, Grid, Sky,
  Space, Grass, Ocean, City at night).
- **Sound:** sound effects (pop, boing, laser, drum, coin, win, magic) and musical notes
  (60 = middle C). Sounds are made by the browser; nothing is downloaded.
- **Pen:** pen down/up (the pen starts **up**, as in Scratch), colour, *next rainbow colour*,
  pen size, stamp, erase all.
- **Control:** wait, repeat, forever, if/else.

Only blocks under **when 🏁 clicked** run. Every program is real Python: **Open as Python** shows
the same program as `turtle` code (with Kalam extras such as `t.say("Hi", 2)` and `t.glide(1, 100, 50)`),
so learners can move from blocks to typing when they are ready.

**Project ideas** (yellow button) opens six ready-made projects to remix: Robo's dance party,
Rocket to the stars, Under the sea, Rainbow flower, Dino's adventure and Butterfly garden.
Good classroom routine: open one, run it, then challenge learners to change one thing at a time.

More ideas: make Robo introduce themselves, draw shapes with the pen, fly the rocket through space with
*forever + move + bounce + next costume*, or make a quiz with *ask* and *say*.

## Tips
* Python works even if the internet drops (after the first visit). C/C++ need the server.
* The 🏅 badges page shows each student's *own* progress. There are no class rankings.
* The settings ⚙️ menu has bigger text, dark mode, a dyslexia-friendly font, and Telugu/Hindi.
* **Cheatsheets** (🧾 in the editor, or *Cheatsheets* on the home page): one page per language
  with the basics. Press 🖨️ Print for a handout; each box has ▶ Try it.
* **📁 My programs** lets students keep several named programs per language on a lab computer.
  Without a login they stay in that browser only; when logged in they are saved to the account.
* **Own accounts**: students can also make their own account (Log in → 👤 *My own account*) with a
  username and password, so their programs follow them home. There's no email, so if one forgets
  the password, the school admin opens **Admin → Reset an own-account password**, types the
  username and a new password, and tells the student. Class students' named programs are saved
  to their class login the same way.
* **Put a program on your school website or LMS**: in the editor press 🔗 Share, then copy the
  code under *Put it on a website* and paste it into an HTML block (Google Sites "Embed",
  Moodle "HTML" editor, WordPress "Custom HTML"). Visitors press Run right on that page.
