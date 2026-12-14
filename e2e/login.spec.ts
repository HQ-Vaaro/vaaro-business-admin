import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";

test("BR-06/Q4: the admin login is English with a Google button", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in with Google" })).toBeVisible();
});

for (const path of ["/", "/salons", "/mfa", "/no-access"]) {
  test(`AUTH-09: no session at ${path} goes to the login page`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  });
}

test("AUTH-09: the Google button asks Supabase for Google with the domain hint from config", async ({ page }) => {
  let authorize = "";
  await page.route("**/auth/v1/authorize**", (route) => { authorize = route.request().url(); return route.fulfill({ status: 200, body: "ok" }); });
  await page.goto("/login");
  await page.getByRole("button", { name: "Sign in with Google" }).click();
  await expect.poll(() => authorize).not.toBe("");
  const q = new URL(authorize).searchParams;
  expect(q.get("provider")).toBe("google");
  expect(q.get("hd")).toBe("example.test"); // NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN of the test run
  expect(q.get("redirect_to")).toBe("http://localhost:3200/auth/callback");
});

test("an ended session shows a sign-in screen with a message, a refused account a generic one", async ({ page }) => {
  await page.goto("/login?expired=1");
  await expect(page.getByText("Your session ended. Please sign in again.")).toBeVisible();
  await page.goto("/login?error=1");
  await expect(page.locator("p[role=alert]")).toHaveText("This account cannot sign in.");
});

test("a stale session cookie ends on the login screen with the expired message", async ({ page, context }) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: "base64-e30", url: "http://localhost:3200" }]);
  await page.goto("/salons");
  await expect(page).toHaveURL(/\/login\?expired=1$/);
  await expect(page.getByText("Your session ended. Please sign in again.")).toBeVisible();
});

test("security headers on every page, and noindex", async ({ page }) => {
  const res = await page.goto("/login");
  const h = res!.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["strict-transport-security"]).toContain("max-age=");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["referrer-policy"]).toBe("no-referrer");
  expect(h["cache-control"]).toBe("no-store");
  expect(h["x-robots-tag"]).toContain("noindex");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("A11Y-03: login has no serious or critical axe violations at 1366x768", async ({ page }) => {
  await page.goto("/login");
  await expectNoSeriousA11y(page);
});
