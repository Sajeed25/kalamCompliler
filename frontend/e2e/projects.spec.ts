import { expect, test } from "@playwright/test";
import { setCode } from "./helpers";

const editor = (page: import("@playwright/test").Page) => page.locator(".cm-content").first();

test("My programs: keep, switch, rename and delete named programs", async ({ page }) => {
  await page.goto("/#/code/python");
  await setCode(page, "print('one')\n");

  // Keep the current code as "First".
  await page.getByTestId("projects-button").click();
  await page.getByTestId("project-name-input").fill("First");
  await page.getByTestId("project-keep").click();
  await expect(page.getByTestId("flash")).toContainText("First");
  await expect(page.getByTestId("project-title")).toContainText("First");

  // Edits now autosave into "First".
  await setCode(page, "print('two')\n");
  await page.waitForTimeout(600);

  // Start a second program from the first example.
  await page.getByTestId("projects-button").click();
  await page.getByTestId("project-name-input").fill("Second");
  await page.getByTestId("project-new").click();
  await expect(page.getByTestId("project-title")).toContainText("Second");
  await expect(editor(page)).toContainText("Hello");

  // Back to the unnamed program, then to "First".
  await page.getByTestId("projects-button").click();
  await page.getByTestId("project-row").filter({ hasText: "Untitled program" }).getByTestId("project-open").click();
  await expect(page.getByTestId("project-title")).toHaveCount(0);
  await expect(editor(page)).toContainText("print('one')");
  await page.getByTestId("projects-button").click();
  await page.getByTestId("project-row").filter({ hasText: "First" }).getByTestId("project-open").click();
  await expect(editor(page)).toContainText("print('two')");

  // It is still open after a reload.
  await page.reload();
  await expect(page.getByTestId("project-title")).toContainText("First");
  await expect(editor(page)).toContainText("print('two')");

  // Rename, then delete the open one: the unnamed program opens.
  await page.getByTestId("projects-button").click();
  await page.getByRole("button", { name: "Rename: First" }).click();
  await page.getByTestId("rename-input").fill("Best one");
  await page.getByTestId("rename-input").press("Enter");
  await expect(page.getByTestId("project-list")).toContainText("Best one");
  await page.getByRole("button", { name: "Delete: Best one" }).click();
  await page.getByTestId("confirm-delete").click();
  await expect(page.getByTestId("project-title")).toHaveCount(0);
  await expect(editor(page)).toContainText("print('one')");
  await page.getByTestId("projects-button").click();
  await expect(page.getByTestId("project-name")).toHaveText(["📝 Untitled program", "📄 Second"]);
});
