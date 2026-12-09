import { expect, test } from "@playwright/test";
import { expectStatus, run, setCode, typeInput } from "./helpers";

// The core promise: open, pick a language, press Run, see Hello World.
for (const [lang, text] of [
  ["python", "Hello, World!"],
  ["c", "Hello, World!"],
  ["cpp", "Hello, World!"],
  ["java", "Hello, World!"],
  ["javascript", "Hello, World!"],
] as const) {
  test(`Hello World runs in ${lang} @tablet`, async ({ page }) => {
    test.setTimeout(180_000); // Java downloads its compiler on the first run
    await page.goto("/");
    await page.getByTestId(`lang-card-${lang}`).click();
    await run(page);
    await expectStatus(page, /Finished/);
    await expect(page.getByTestId("output-text")).toContainText(text);
  });
}

test("C program asks for input inside the output screen", async ({ page }) => {
  await page.goto("/#/code/c");
  await setCode(page, '#include <stdio.h>\nint main() {\n    int a;\n    printf("Number? ");\n    scanf("%d", &a);\n    printf("Double: %d\\n", a * 2);\n    return 0;\n}\n');
  await run(page);
  await expect(page.getByTestId("output-text")).toContainText("Number?");
  await typeInput(page, "21");
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Double: 42");
});

test("Python input() and friendly errors", async ({ page }) => {
  await page.goto("/#/code/python");
  await setCode(page, 'age = int(input("Age? "))\nprint("Next year:", age + 1)\n');
  await run(page);
  await typeInput(page, "nine");
  await expect(page.getByTestId("error-simple")).toContainText("whole number");
  await setCode(page, 'pritn("hello")\n');
  await run(page);
  await expect(page.getByTestId("error-simple")).toContainText("Did you mean 'print'?");
  await expect(page.locator(".cm-error-line")).toHaveCount(1);
});

test("C compile error is explained simply with the full error collapsible", async ({ page }) => {
  await page.goto("/#/code/c");
  await setCode(page, '#include <stdio.h>\nint main() {\n    printf("hi")\n    return 0;\n}\n');
  await run(page);
  await expect(page.getByTestId("error-simple")).toContainText("semicolon");
  await expect(page.getByText("Full error (for experts)")).toBeVisible();
});

test("infinite loop in C hits the time limit with the spec message", async ({ page }) => {
  await page.goto("/#/code/c");
  await setCode(page, "int main() {\n    while (1) { }\n}\n");
  await run(page);
  await expect(page.getByTestId("error-simple")).toHaveText("Your program ran for too long — maybe a loop never stops? 🔁", { timeout: 40_000 });
});

test("examples library opens and loads an example", async ({ page }) => {
  await page.goto("/#/code/python");
  await page.getByTestId("examples-button").click();
  await page.getByTestId("example-turtle_star").click();
  const confirm = page.getByTestId("confirm-replace");
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await expect(page.locator(".cm-content")).toContainText("begin_fill");
  await run(page);
  await expectStatus(page, /Finished/);
});

test("UI switches to Telugu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.locator("#ui-lang").selectOption("te");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ఈరోజు ఏం కోడ్ చేద్దాం?");
});

for (const [code, heading, done] of [
  ["kn", "ಇಂದು ನೀವು ಏನು ಕೋಡ್ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?", "ಮುಗಿಯಿತು"],
  ["ta", "இன்று என்ன கோடு எழுதப் போகிறாய்?", "முடிந்தது"],
  ["mr", "आज तुला काय कोड करायचे आहे?", "पूर्ण झाले"],
] as const) {
  test(`UI switches to ${code}, font loads and a program runs`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Settings/ }).click();
    await page.locator("#ui-lang").selectOption(code);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe(code);
    await page.keyboard.press("Escape");
    await page.getByTestId("lang-card-python").click();
    await run(page);
    if (done) await expectStatus(page, new RegExp(done));
  });
}

test("an activity opens its example with the challenge, and runs @tablet", async ({ page }) => {
  await page.goto("/");
  await page.getByTestId("activity-turtle-star").click();
  await expect(page.getByTestId("activity-challenge")).toContainText('Change "gold" to "skyblue"');
  await expect(page.locator(".cm-content")).toContainText("begin_fill");
  await run(page);
  await expectStatus(page, /Finished/);
});

test("no AI features are shown anywhere", async ({ page }) => {
  for (const route of ["/", "/#/code/python", "/#/code/c", "/#/code/javascript", "/#/cheatsheet/java", "/#/badges", "/embed.html#lang=python"]) {
    await page.goto(route);
    await page.waitForTimeout(500);
    await expect(page.getByText(/explain my code|\bAI\b/i)).toHaveCount(0);
  }
});

test("CBSE syllabus programs: filter, chapter chips, CSV file handling and statistics run", async ({ page }) => {
  await page.goto("/#/code/python");
  await page.getByTestId("examples-button").click();
  await page.getByTestId("cbse-only").check();
  await expect(page.getByText("Class 12").first()).toBeVisible();
  await page.getByTestId("example-cbse_csv_file").click();
  const confirm = page.getByTestId("confirm-replace");
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await run(page);
  await typeInput(page, "ravi07");
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Password for ravi07 is moon456");

  await page.getByTestId("examples-button").click();
  await page.getByTestId("example-cbse_modules").click();
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
  await run(page);
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Median: 78");
});

test("Urdu: right-to-left page, code stays left-to-right", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.locator("#ui-lang").selectOption("ur");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("آج کیا کوڈ کرنا ہے؟");
  expect(await page.evaluate(() => document.documentElement.dir)).toBe("rtl");
  await page.getByTestId("lang-card-python").click();
  await run(page);
  await expectStatus(page, /مکمل/);
  expect(await page.getByTestId("code-editor").evaluate((e) => getComputedStyle(e).direction)).toBe("ltr");
  expect(await page.getByTestId("output-text").evaluate((e) => getComputedStyle(e).direction)).toBe("ltr");
});
