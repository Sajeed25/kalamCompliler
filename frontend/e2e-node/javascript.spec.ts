import { expect, test } from "@playwright/test";
import { setCode } from "../e2e/helpers";

// The production server's CSP lets only the JavaScript runner worker evaluate code.
test("JavaScript programs run under the production CSP", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/#/code/javascript");
  await setCode(page, 'const nums = [3, 1, 2].sort();\nconsole.log("Sorted:", nums);\n');
  await page.getByTestId("run-button").click();
  await expect(page.getByTestId("output-text")).toHaveText("Sorted: [ 1, 2, 3 ]\n");
  expect(errors.filter((e) => /Content Security Policy/i.test(e))).toEqual([]);
  // ...and the page itself still may not eval.
  const pageCsp = (await page.request.get("/")).headers()["content-security-policy"];
  expect(pageCsp).toContain("script-src 'self' 'wasm-unsafe-eval';");
});
