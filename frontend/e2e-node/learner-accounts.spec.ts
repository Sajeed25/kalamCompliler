import { expect, test, type APIRequestContext } from "@playwright/test";
import { setCode } from "../e2e/helpers";

/** An admin token: the school's first teacher (made by classroom.spec, or here if run alone). */
async function adminToken(request: APIRequestContext): Promise<string> {
  const creds = { email: "head@school.local", password: "password123" };
  let res = await request.post("/api/auth/teacher/login", { data: creds });
  if (!res.ok()) {
    await request.post("/api/auth/teacher/register", {
      data: { name: "Head Teacher", ...creds },
    });
    res = await request.post("/api/auth/teacher/login", { data: creds });
  }
  expect(res.ok()).toBeTruthy();
  return (await res.json()).token;
}

test("Own account: sign up, programs follow the learner to another computer, password reset, delete", async ({
  browser,
  request,
}) => {
  // Computer 1: sign up with only a username and password.
  const pc1 = await browser.newContext();
  const page = await pc1.newPage();
  await page.goto("/");
  await page.getByTestId("signup-banner").getByRole("link", { name: /Sign up free/ }).click();
  await expect(page.getByTestId("tab-account")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("mode-register")).toHaveAttribute("aria-pressed", "true");
  await page.getByTestId("username-dice").click();
  await expect(page.locator("#l-user")).toHaveValue(/^[a-z]+\.[a-z]+\d\d$/);
  await page.locator("#l-user").fill("Ravi.K7");
  await expect(page.locator("#l-user")).toHaveValue("ravi.k7");
  await page.locator("#l-pass").fill("secret12");
  await page.locator("#l-again").fill("secret99");
  await page.getByTestId("account-submit").click();
  await expect(page.getByRole("alert")).toContainText("not the same");
  await page.locator("#l-again").fill("secret12");
  await expect(page.getByTestId("signup-checks").locator("li.font-bold")).toHaveCount(3);
  await page.getByTestId("account-submit").click();

  // Welcome steps: pick a buddy, pick where to start, then the first program opens.
  await expect(page.getByRole("heading", { name: "Welcome, ravi.k7! 🎉" })).toBeVisible();
  await page.getByTestId("avatar-option").filter({ hasText: "🦉" }).click();
  await page.getByTestId("welcome-next").click();
  await page.getByTestId("goal-python").click();
  await page.getByTestId("welcome-next").click();
  await page.getByTestId("welcome-start").click();
  await expect(page).toHaveURL(/#\/code\/python/);
  await expect(page.getByTestId("account-link")).toContainText("🦉");
  await page.goto("/#/account");
  await expect(page.getByTestId("account-count")).toContainText("0 programs");
  await expect(page.getByTestId("journey-count")).toContainText("0 of 6");

  // Keep a named program; it is uploaded to the account.
  await page.goto("/#/code/python");
  await setCode(page, "print('from computer one')\n");
  await page.getByTestId("projects-button").click();
  await expect(page.getByTestId("projects-help")).toContainText("ravi.k7");
  await page.getByTestId("project-name-input").fill("Cloud one");
  await page.getByTestId("project-keep").click();
  await expect(page.getByTestId("project-title")).toContainText("Cloud one");
  await expect
    .poll(
      async () =>
        (
          await page.evaluate(() =>
            fetch("/api/programs", {
              headers: {
                Authorization: `Bearer ${JSON.parse(localStorage.getItem("kalam:session")!).token}`,
              },
            }).then((r) => r.json()),
          )
        ).length,
      { timeout: 30_000 },
    )
    .toBe(1);

  // Logging out removes the account's programs from this shared computer.
  await page.getByTestId("logout").click();
  await expect(page.getByTestId("account-link")).toHaveCount(0);
  await page.goto("/#/code/python");
  await page.getByTestId("projects-button").click();
  await expect(page.getByTestId("project-list")).not.toContainText("Cloud one");
  await pc1.close();

  // Computer 2: log in and the program is back.
  const pc2 = await browser.newContext();
  const page2 = await pc2.newPage();
  await page2.goto("/#/login?as=account");
  await page2.locator("#l-user").fill("ravi.k7");
  await page2.locator("#l-pass").fill("wrong-one");
  await page2.getByTestId("account-submit").click();
  await expect(page2.getByRole("alert")).toContainText("not right");
  await page2.locator("#l-pass").fill("secret12");
  await page2.getByTestId("account-submit").click();
  // Home greets them with their buddy and their first steps (synced from computer 1).
  await expect(page2.getByTestId("welcome-back")).toContainText("Welcome back, ravi.k7!");
  await expect(page2.getByTestId("welcome-back")).toContainText("🦉");
  await expect(page2.getByTestId("journey-count")).toContainText(/[1-6] of 6/);
  await page2.goto("/#/account");
  await expect(page2.getByTestId("account-count")).toContainText("1 program saved");
  await page2.goto("/#/code/python");
  await page2.getByTestId("projects-button").click();
  await page2
    .getByTestId("project-row")
    .filter({ hasText: "Cloud one" })
    .getByTestId("project-open")
    .click();
  await expect(page2.locator(".cm-content").first()).toContainText(
    "from computer one",
  );

  // Change password (a wrong current password is refused without logging out).
  await page2.goto("/#/account");
  const form = page2.getByTestId("change-password");
  await form.getByLabel("Current password").fill("nope-nope");
  await form.getByLabel("New password").fill("newsecret1");
  await form.getByLabel("Type the password again").fill("newsecret1");
  await form.getByRole("button").click();
  await expect(form.getByRole("alert")).toContainText("isn't right");
  await form.getByLabel("Current password").fill("secret12");
  await form.getByRole("button").click();
  await expect(form.getByRole("status")).toContainText("Password changed");

  // A teacher-admin resets a forgotten password.
  const token = await adminToken(request);
  const reset = await request.put("/api/admin/learners/password", {
    headers: { Authorization: `Bearer ${token}` },
    data: { username: "ravi.k7", password: "fromteacher" },
  });
  expect(reset.ok()).toBeTruthy();
  expect(
    (
      await request.post("/api/auth/learner/login", {
        data: { username: "ravi.k7", password: "fromteacher" },
      })
    ).ok(),
  ).toBeTruthy();

  // Delete the account: it and its programs are gone.
  page2.on("dialog", (d) => void d.accept());
  const del = page2.getByTestId("delete-account");
  await del.getByLabel("Password").fill("fromteacher");
  await del.getByRole("button").click();
  await expect(page2.getByTestId("account-link")).toHaveCount(0);
  expect(
    (
      await request.post("/api/auth/learner/login", {
        data: { username: "ravi.k7", password: "fromteacher" },
      })
    ).status(),
  ).toBe(401);
  await pc2.close();
});
