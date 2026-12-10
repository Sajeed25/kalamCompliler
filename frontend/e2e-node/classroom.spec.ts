import { expect, test, type Page } from "@playwright/test";
import { setCode } from "../e2e/helpers";

const token = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("kalam:session") ?? "{}").token as string);

test.describe.configure({ mode: "serial" });

test("Hostinger-style classroom: setup, class, PIN login, browser-checked assignments, exam, report", async ({ page, request }) => {
  // 1. First-time setup: the first teacher becomes the admin (no invite code needed).
  await page.goto("/#/login");
  await page.getByRole("tab", { name: /teacher/i }).click();
  await expect(page.getByTestId("setup-note")).toBeVisible();
  await page.locator("#t-name").fill("Head Teacher");
  await page.locator("#t-email").fill("head@school.local");
  await page.locator("#t-pass").fill("password123");
  await page.getByRole("button", { name: "Create facilitator account" }).click();
  await page.getByRole("link", { name: /Admin/ }).click();
  await page.getByTestId("invite-input").fill("ROBO-2026");
  await page.getByRole("button", { name: /Save code/ }).click();
  await expect(page.getByText("Invite code saved")).toBeVisible();

  // 2. A second teacher signs up with the invite code and makes a class.
  const reg = await request.post("/api/auth/teacher/register", { data: { name: "Ms Rao", email: "rao@school.local", password: "password123", invite_code: "ROBO-2026" } });
  expect(reg.ok()).toBeTruthy();
  await page.getByRole("button", { name: /Log out/ }).click();
  await page.goto("/#/login");
  await page.getByRole("tab", { name: /teacher/i }).click();
  await page.locator("#t-email").fill("rao@school.local");
  await page.locator("#t-pass").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.locator("#class-name").fill("Grade 5 A");
  await page.getByRole("button", { name: "Create" }).click();
  const code = (await page.getByTestId("class-code-display").textContent())!.trim();
  const classId = Number(page.url().split("/").pop());
  await page.getByRole("tab", { name: /Students/ }).click();
  await page.locator("#names").fill("Asha");
  await page.getByRole("button", { name: "Add and make PINs" }).click();
  const pin = (await page.getByTestId("new-pin").first().textContent())!.trim();
  await page.keyboard.press("Escape");

  // 3. Assignments: Python with a secret test, C with input, and a timed exam.
  const auth = { Authorization: `Bearer ${await token(page)}` };
  const mk = (data: object) => request.post(`/api/classes/${classId}/assignments`, { headers: auth, data });
  await mk({ title: "Double it", instructions: "Read a number, print double.", language: "python", starter_code: "n = int(input('Number? '))\n", tests: [{ input: "4", expected: "8" }, { input: "10", expected: "20", hidden: true }], match_mode: "exact" });
  await mk({ title: "Add in C", instructions: "Read two numbers, print the sum.", language: "c", tests: [{ input: "2 3", expected: "5" }], match_mode: "contains" });
  await mk({ title: "Java: twice", instructions: "Read a number, print it twice as big.", language: "java", tests: [{ input: "6", expected: "12" }, { input: "50", expected: "100", hidden: true }], match_mode: "contains" });
  await mk({ title: "Exam: say hi", instructions: "Print hi", language: "python", tests: [{ input: "", expected: "hi" }], match_mode: "exact", exam_minutes: 15, block_paste: true });

  // 4. Student: class code -> name -> PIN.
  await page.getByRole("button", { name: /Log out/ }).click();
  await page.goto("/#/login");
  await page.getByTestId("tab-class").click();
  await page.getByTestId("class-code").fill(code);
  await page.getByRole("button", { name: /Next/ }).click();
  await page.getByRole("button", { name: "Asha" }).click();
  for (const d of pin) await page.getByTestId(`pin-${d}`).click();
  await expect(page.getByText("Double it")).toBeVisible();

  // Python, checked in the browser, compared on the server (secret test included).
  await page.getByText("Double it").click();
  await setCode(page, "n = int(input('Number? '))\nprint(n * 2)\n");
  await page.getByTestId("check-button").click();
  await expect(page.getByText("All tests passed! Amazing work!")).toBeVisible();

  // C, compiled and checked in the browser.
  await page.goto("/#/student");
  await page.getByText("Add in C").click();
  await setCode(page, '#include <stdio.h>\nint main() {\n    int a, b;\n    printf("Two numbers: ");\n    scanf("%d %d", &a, &b);\n    printf("%d\\n", a + b);\n    return 0;\n}\n');
  await page.getByTestId("check-button").click();
  await expect(page.getByText("All tests passed! Amazing work!")).toBeVisible();

  // Java, compiled and checked in the browser (Scanner input). The production server's
  // CSP must let the Java workers start (TeaVM's glue code needs eval).
  await page.goto("/#/student");
  await page.getByText("Java: twice").click();
  await setCode(page, 'import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        System.out.print("Number? ");\n        System.out.println(sc.nextInt() * 2);\n    }\n}\n');
  await page.getByTestId("check-button").click();
  await expect(page.getByText("All tests passed! Amazing work!")).toBeVisible({ timeout: 60_000 });

  // Exam: start screen, then the timer and a passing check.
  await page.goto("/#/student");
  await page.getByText("Exam: say hi").click();
  await expect(page.getByTestId("exam-start")).toContainText("15 minutes");
  await page.getByTestId("exam-start-button").click();
  await expect(page.getByTestId("exam-timer")).toContainText("Time left: 1");
  await setCode(page, "print('hi')\n");
  await page.getByTestId("check-button").click();
  await expect(page.getByText("All tests passed! Amazing work!")).toBeVisible();

  // 5. Teacher: report tab and CSV export.
  await page.getByRole("button", { name: /Log out/ }).click();
  await page.goto("/#/login");
  await page.getByRole("tab", { name: /teacher/i }).click();
  await page.locator("#t-email").fill("rao@school.local");
  await page.locator("#t-pass").fill("password123");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: /Welcome, Ms Rao/ })).toBeVisible();
  await page.goto(`/#/teacher/class/${classId}`);
  await page.getByTestId("report-tab").click();
  await expect(page.getByTestId("class-report")).toContainText("Asha");
  await expect(page.getByTestId("class-report")).toContainText("4/4");
  const t2 = { Authorization: `Bearer ${await token(page)}` };
  const list = await (await request.get(`/api/classes/${classId}`, { headers: t2 })).json();
  const csv = await request.get(`/api/assignments/${list.assignments.at(-1).id}/export.csv`, { headers: t2 });
  expect(await csv.text()).toMatch(/Asha,2,2,1,/);
});
