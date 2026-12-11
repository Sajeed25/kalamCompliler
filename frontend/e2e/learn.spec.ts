import { expect, test } from "@playwright/test";
import { expectStatus, setCode } from "./helpers";

// Learning features: everything runs in the browser, no server needed.

test("home shows Learn and play; tour opens from settings", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("learn-challenges")).toBeVisible();
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.getByTestId("tour-button").click();
  await expect(page.getByTestId("tour")).toBeVisible();
  for (let i = 0; i < 5; i++) await page.getByTestId("tour-next").click();
  await page.getByTestId("tour-next").click(); // "Let's code!"
  await expect(page.getByTestId("tour")).toHaveCount(0);
});

test("a challenge checks itself and can be solved", async ({ page }) => {
  await page.goto("/#/challenges");
  await page.getByTestId("challenge-py-add").click();
  await expect(page.getByTestId("challenge-panel")).toBeVisible();
  // Starter code is not a solution.
  await page.getByTestId("challenge-check").click();
  await expect(page.getByTestId("challenge-result")).toContainText(/0 of 4/);
  await setCode(page, "a = int(input())\nb = int(input())\nprint(a + b)\n");
  await page.getByTestId("challenge-check").click();
  await expect(page.getByTestId("challenge-result")).toContainText(/All tests passed/);
  await page.goto("/#/challenges");
  await expect(page.getByTestId("challenges-solved")).toContainText("1 of");
});

test("quiz: answer, explanation, score", async ({ page }) => {
  await page.goto("/#/quiz");
  await page.getByTestId("quiz-basics").click();
  await page.getByTestId("quiz-option-1").click(); // 3 + 4 * 2 = 11
  await expect(page.getByTestId("quiz-feedback")).toContainText("Right");
  await page.getByTestId("quiz-next").click();
  await page.getByTestId("quiz-option-0").click(); // wrong
  await expect(page.getByTestId("quiz-feedback")).toContainText("Not quite");
});

test("robot maze: level 1 solved, crash explained", async ({ page }) => {
  await page.goto("/#/robot/1");
  await setCode(page, "turn_left()\nmove()\n");
  await page.getByTestId("robot-run").click();
  await expect(page.getByTestId("robot-crash")).toContainText(/wall/);
  await expect(page.getByTestId("robot-crash")).toContainText("line 2");
  await setCode(page, "for i in range(4):\n    move()\n");
  await page.getByTestId("robot-run").click();
  await expect(page.getByTestId("robot-win")).toBeVisible();
  await expect(page.getByTestId("robot-win")).toContainText("⭐⭐⭐");
  await expect(page.getByTestId("robot-level-1")).toContainText("⭐");
});

test("block coding makes Python and runs it", async ({ page }) => {
  await page.goto("/#/blocks");
  await expect(page.getByTestId("blocks-code")).toContainText("print('Hello from blocks!')");
  await expect(page.getByTestId("blocks-code")).toContainText("t.forward(100)");
  await expect(page.getByTestId("blocks-code")).toContainText('t = turtle.Turtle(shape="robo")');
  await expect(page.getByTestId("blocks-code")).toContainText("t.say(");
  // Project ideas load a ready-made project into the workspace.
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("blocks-ideas").click();
  await page.getByTestId("idea-dance").click();
  await expect(page.getByTestId("blocks-code")).toContainText('turtle.backdrop("city")');
  await expect(page.getByTestId("blocks-code")).toContainText("turtle.celebrate()");
  page.once("dialog", (d) => d.accept());
  await page.getByTestId("blocks-ideas").click();
  await page.getByTestId("idea-flower").click();
  await expect(page.getByTestId("blocks-code")).toContainText("t.rainbow()");
  await page.evaluate(() => localStorage.removeItem("kalam:blocks"));
  await page.reload();
  await page.getByTestId("blocks-run").click();
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Hello from blocks!");
  await page.getByTestId("blocks-to-python").click();
  await expect(page).toHaveURL(/#\/code\/python/);
  await expect(page.locator(".cm-content")).toContainText("Hello from blocks!");
});

test("Robo, the stage character: speech, glide, costumes and bounce run as Python", async ({ page }) => {
  await page.goto("/#/code/python");
  await setCode(
    page,
    [
      "import turtle",
      'turtle.backdrop("grid")',
      't = turtle.Turtle(shape="robo")',
      'print(t.isdown(), t.shape())',
      't.say("Hi", 0.2)',
      "t.glide(0.2, 100, 50)",
      "t.next_costume()",
      "t.set_size(150)",
      "t.goto(400, 0)",
      "t.bounce()",
      "print(t.shape(), t.size(), t.position(), t.heading())",
      't.shape("dino")',
      "t.next_costume()",
      't.set_effect("colour", 50)',
      't.change_effect("ghost", 150)',
      "t.rainbow()",
      "t.random_position()",
      "t.play_note(60, 0.2)",
      't.play_sound("pop")',
      "turtle.celebrate()",
      "x, y = t.position()",
      "print(t.shape(), t.color()[0], abs(x) <= 240 and abs(y) <= 240, t._effects)",
      "",
    ].join("\n"),
  );
  await page.getByTestId("run-button").click();
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("False robo");
  await expect(page.getByTestId("output-text")).toContainText("robo-wave 150.0 (240.0, 0.0) 180.0");
  await expect(page.getByTestId("output-text")).toContainText("dino-step red True {'colour': 50.0, 'ghost': 100.0}");
});

test("watch it run: step through a program and see variables", async ({ page }) => {
  await page.goto("/#/code/python");
  await setCode(page, "x = 2\nfor i in range(3):\n    x = x * 2\nprint(x)\n");
  await page.getByTestId("step-button").click();
  await expect(page.getByTestId("step-player")).toBeVisible();
  await expect(page.getByTestId("step-status")).toContainText("line 1");
  await page.getByTestId("step-next").click();
  await expect(page.getByTestId("step-vars")).toContainText("2");
  await expect(page.locator(".cm-step-line")).toHaveCount(1);
  await page.getByRole("button", { name: "Last step" }).click();
  await expect(page.getByTestId("step-status")).toContainText("Finished");
  await expect(page.getByTestId("step-vars")).toContainText("16");
});

test("share by link without a server, with QR; the link opens the code", async ({ page, context }) => {
  // Pretend there is no server (like plain web hosting): the code goes inside the link.
  await page.route("**/api/**", (route) => route.fulfill({ status: 404, body: "{}" }));
  await page.goto("/#/code/python");
  await setCode(page, 'print("shared hello")\n');
  await page.getByTestId("share-button").click();
  const link = await page.getByTestId("share-link").inputValue();
  await expect(page.getByTestId("share-qr")).toBeVisible();
  const other = await context.newPage();
  await other.addInitScript(() => localStorage.clear());
  await other.goto(link.replace(/^https?:\/\/[^/]+/, ""));
  await expect(other.locator(".cm-content")).toContainText("shared hello");
});

test("errors can be read aloud", async ({ page }) => {
  await page.goto("/#/code/python");
  await setCode(page, "print(hello)\n");
  await page.getByTestId("run-button").click();
  await expect(page.getByTestId("read-aloud")).toBeVisible();
});

test("certificates unlock and show the name", async ({ page }) => {
  await page.addInitScript(() => {
    const done: Record<string, number> = {};
    for (const id of ["py-greet", "py-add", "py-even-odd", "py-table", "py-largest"]) done[`challenge/${id}`] = 1;
    localStorage.setItem("kalam:progress", JSON.stringify({ stars: {}, badges: {}, counters: { runs: 0, fixes: 0 }, done }));
  });
  await page.goto("/#/certificates");
  await expect(page.getByTestId("cert-open-python_champion")).toHaveCount(0);
  await page.getByTestId("cert-name-input").fill("Asha Rao");
  await page.getByTestId("cert-open-python_starter").click();
  await expect(page.getByTestId("certificate")).toContainText("Python Starter");
  await expect(page.getByTestId("cert-name")).toHaveText("Asha Rao");
});
