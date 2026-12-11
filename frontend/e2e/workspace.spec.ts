import { test, expect } from "@playwright/test";
import { setCode, run, expectStatus } from "./helpers";

// The upgraded editor workspace: every new control is real and drives the existing behaviour.

test("console tabs show the compiler's own message and run details", async ({ page }) => {
  await page.goto("/#/code/python");
  await setCode(page, 'print("hi")\nprint(nme)\n');
  await run(page);
  await expectStatus(page, /Needs a fix/);
  // The friendly card stays in the console, the original traceback is untouched in Problems.
  await expect(page.getByTestId("error-simple")).toBeVisible();
  await expect(page.getByTestId("output-tab-problems")).toContainText("1");
  await page.getByTestId("output-tab-problems").click();
  await expect(page.getByTestId("problems-raw")).toContainText("NameError: name 'nme' is not defined");
  await page.getByTestId("output-tab-info").click();
  await expect(page.getByTestId("info-panel")).toContainText("Runtime error");
  // Running again brings the console back to the front.
  await setCode(page, 'print("fixed")\n');
  await run(page);
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toHaveText("fixed\n");
  await expect(page.getByTestId("output-tab-console")).toHaveAttribute("aria-selected", "true");
  // Clear lives in the console header now.
  await page.getByTestId("clear-button").click();
  await expect(page.getByTestId("output-text")).toHaveCount(0);
});

test("program tools rail, search, cursor, Ctrl+S, expand and resize", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#/code/python");
  for (const id of ["projects-button", "examples-button", "open-button", "save-button", "cheatsheet-button"]) {
    await expect(page.getByTestId(id)).toBeVisible();
  }
  await setCode(page, "x = 1\nprint(x)\n");
  await expect(page.getByTestId("cursor-pos")).toHaveText("Ln 3, Col 1");

  await page.getByTestId("search-button").click();
  await expect(page.locator(".cm-search")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".cm-search")).toHaveCount(0);

  await page.getByTestId("copy-code").click();
  await expect(page.getByTestId("flash")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("x = 1\nprint(x)\n");

  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByTestId("expand-button").click();
  await expect(page.getByTestId("run-status")).toBeHidden();
  await run(page); // Run always shows the output again
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toHaveText("1\n");

  const handle = page.getByTestId("split-handle");
  const before = Number(await handle.getAttribute("aria-valuenow"));
  await handle.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(handle).toHaveAttribute("aria-valuenow", String(before - 4));
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.getByTestId("split-handle")).toHaveAttribute("aria-valuenow", String(before - 4));
});

test("theme switch in the header and the quick language picker", async ({ page }) => {
  await page.goto("/#/code/c");
  await page.getByTestId("theme-toggle").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByTestId("theme-toggle").click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByTestId("ui-lang-quick").selectOption("hi");
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.getByTestId("ui-lang-quick").selectOption("en");
});

test("phones and tablets: More menu opens the same tools @tablet", async ({ page, isMobile }) => {
  test.skip(!isMobile, "tablet project only");
  await page.goto("/#/code/python");
  await expect(page.getByTestId("examples-button")).toHaveCount(0);
  await page.getByTestId("more-button").click();
  await page.getByTestId("examples-button").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  // No sideways scrolling on a small screen.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
