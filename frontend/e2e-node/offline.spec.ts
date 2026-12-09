import { expect, test } from "@playwright/test";

test("prepare this computer for offline downloads Python, the C/C++ compiler and Java", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/");
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.getByTestId("offline-button").click();
  await page.getByTestId("offline-start").click();
  await expect(page.getByTestId("offline-ready")).toBeVisible({ timeout: 150_000 });
  const cached = await page.evaluate(async () => (await (await caches.open("kalam-runtime-v1")).keys()).map((r) => new URL(r.url).pathname));
  expect(cached).toContain("/pyodide/pyodide.asm.wasm");
  expect(cached).toContain("/clang/llvm.core.wasm.kgz");
  expect(cached).toContain("/java/compiler.wasm.kgz");
  // Opening the dialog again says it's ready straight away.
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Settings/ }).click();
  await page.getByTestId("offline-button").click();
  await expect(page.getByTestId("offline-ready")).toBeVisible();
});
