import { expect, test } from "@playwright/test";
import { expectStatus, run, setCode } from "./helpers";

// Simulates web hosting that doesn't send the COOP/COEP headers (and no service worker yet):
// the page is not cross-origin isolated, so SharedArrayBuffer doesn't exist.
// Regression test for "selecting Python shows a blank screen".
test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    const headers = { ...response.headers() };
    delete headers["cross-origin-opener-policy"];
    delete headers["cross-origin-embedder-policy"];
    await route.fulfill({ response, headers });
  });
});

test("Python still works without cross-origin isolation", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  expect(await page.evaluate(() => self.crossOriginIsolated)).toBe(false);
  await page.getByTestId("lang-card-python").click();
  await run(page);
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Hello, World!");

  await setCode(page, 'name = input("Name? ")\n');
  await run(page);
  await expect(page.getByTestId("error-simple")).toContainText("reload the page");
  expect(errors).toEqual([]);
});

test("C runs without cross-origin isolation or a backend; input() explains how to fix", async ({ page }) => {
  test.setTimeout(180_000);
  await page.route("**/api/**", (route) => route.fulfill({ status: 404, contentType: "text/html", body: "x" }));
  await page.goto("/#/code/c");
  await run(page);
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Hello, World!");
  await setCode(page, '#include <stdio.h>\nint main() {\n    int a;\n    scanf("%d", &a);\n    return 0;\n}\n');
  await run(page);
  await expect(page.getByTestId("error-simple")).toContainText("reload the page");
});

test("Java runs without cross-origin isolation; Scanner explains how to fix", async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto("/#/code/java");
  await run(page);
  await expectStatus(page, /Finished/);
  await expect(page.getByTestId("output-text")).toContainText("Hello, World!");
  await setCode(page, "import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        int n = new Scanner(System.in).nextInt();\n    }\n}\n");
  await run(page);
  await expect(page.getByTestId("error-simple")).toContainText("reload the page");
});
