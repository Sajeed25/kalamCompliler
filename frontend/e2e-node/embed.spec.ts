import { expect, test } from "@playwright/test";

// Chromium blocks public pages from framing localhost ("local network access"); a real
// school site frames the public compile.robokalam.com, so switch that check off here.
test.use({ launchOptions: { executablePath: process.env.PW_CHROMIUM || undefined, args: ["--disable-features=LocalNetworkAccessChecks"] } });

// A school website on another domain shows the widget in an <iframe>.
test("embed widget works inside another website", async ({ page, baseURL }) => {
  const code = "print('Hello from Kalam')\n";
  await page.goto("/");
  const packed = await page.evaluate(async (c) => {
    const out = new Blob([new TextEncoder().encode(c)]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    const b = new Uint8Array(await new Response(out).arrayBuffer());
    return "z." + btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }, code);
  const school = "http://school.example/club.html";
  await page.route(school, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><h1>Our coding club</h1><iframe id="k" src="${baseURL}/embed.html#lang=python&code=${packed}" width="800" height="420"></iframe>`,
    }),
  );
  await page.goto(school);
  const frame = page.frameLocator("#k");
  await expect(frame.locator(".cm-content")).toContainText("Hello from Kalam");
  await frame.getByTestId("run-button").click();
  await expect(frame.getByTestId("output-text")).toContainText("Hello from Kalam", { timeout: 60_000 });

  // Not cross-origin isolated inside another site: input() points to the full compiler.
  await frame.locator(".cm-content").click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText("n = input('Name? ')\nprint(n)\n");
  await frame.getByTestId("run-button").click();
  await expect(frame.getByTestId("embed-no-input")).toBeVisible({ timeout: 30_000 });
  await expect(frame.getByTestId("embed-no-input").locator("a")).toHaveAttribute("href", /#\/code\/python\?code=z\./);
});

test("only the widget may be framed", async ({ request }) => {
  const app = (await request.get("/")).headers()["content-security-policy"];
  expect(app).toContain("frame-ancestors 'none'");
  const embed = await request.get("/embed.html");
  expect(embed.headers()["content-security-policy"]).toContain("frame-ancestors *");
  expect(embed.headers()["cross-origin-resource-policy"]).toBe("cross-origin");
});
