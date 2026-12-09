import { expect, test } from "@playwright/test";
import { expectStatus, run, typeInput } from "./helpers";

test("cheatsheet: open from the editor, try a box, switch language, print on one page", async ({ page }) => {
  await page.goto("/#/code/python");
  await page.getByTestId("cheatsheet-button").click();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Python cheatsheet");
  await expect(page.locator("section.cheatsheet-card")).toHaveCount(10);

  // "Try it" opens the box in the editor, ready to run.
  await page.getByTestId("try-input").click();
  await expect(page).toHaveURL(/#\/code\/python$/);
  await expect(page.locator(".cm-content")).toContainText('input("Your name? ")');
  await run(page);
  await typeInput(page, "Asha");
  await typeInput(page, "12");
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("next year you will be 13");

  // Other languages, and section titles in the student's language.
  await page.goto("/#/cheatsheet/python");
  await page.getByTestId("cheatsheet-javascript").click();
  await expect(page.locator("section.cheatsheet-card").first()).toContainText("console.log");

  // Prints on one A4 page, without buttons.
  await page.emulateMedia({ media: "print" });
  await expect(page.getByTestId("cheatsheet-print")).toBeHidden();
  const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages).toBe(1);
});

test("cheatsheet titles follow the UI language", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.locator("#ui-lang").selectOption("hi");
  await page.keyboard.press("Escape");
  await page.goto("/#/cheatsheet/c");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("C चीटशीट");
  await expect(page.locator("#cs-loops")).toContainText("लूप से बार-बार करो");
});
