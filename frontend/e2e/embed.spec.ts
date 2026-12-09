import { expect, test } from "@playwright/test";
import { expectStatus, run, setCode, typeInput } from "./helpers";

test("share dialog gives embed code; the widget runs the program and opens it in full", async ({ page, context }) => {
  await page.goto("/#/code/python");
  await setCode(page, 'name = input("Name? ")\nprint("Hi", name)\n');
  await page.getByTestId("share-button").click();
  const html = await page.getByTestId("embed-code").inputValue();
  expect(html).toMatch(/^<iframe src="http:\/\/[^"]+\/embed\.html#lang=python&code=z\.[\w-]+&ui=en" title="Python program you can run"/);
  const src = /src="([^"]+)"/.exec(html)![1];

  // Opened on its own (as a page), the widget is cross-origin isolated, so input works.
  const widget = await context.newPage();
  await widget.goto(src);
  await expect(widget.locator(".cm-content")).toContainText('input("Name? ")');
  await run(widget);
  await typeInput(widget, "Asha");
  await expectStatus(widget, /Finished/);
  await expect(widget.getByTestId("output-text")).toContainText("Hi Asha");

  // Friendly errors work in the widget too.
  await setCode(widget, 'pritn("hi")\n');
  await run(widget);
  await expect(widget.getByTestId("error-simple")).toContainText("Did you mean 'print'?");

  // "Open in Kalam Compiler" carries the visitor's code, even right after an edit.
  await setCode(widget, 'print("fresh")\n');
  const [full] = await Promise.all([context.waitForEvent("page"), widget.getByTestId("embed-open").click()]);
  await full.waitForLoadState();
  // This browser already has the student's own code, so the app asks before replacing it.
  await full.getByTestId("open-shared").click();
  await expect(full.locator(".cm-content")).toContainText('print("fresh")');
});

test("embed widget in Telugu, JavaScript", async ({ page }) => {
  await page.goto("/embed.html#lang=javascript&ui=te");
  await expect(page.getByTestId("run-button")).toContainText("రన్");
  await run(page);
  await expectStatus(page, /.+/);
  await expect(page.getByTestId("output-text")).toContainText("Hello");
});
