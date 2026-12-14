import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";

test("BR-06/Q4, TE-19: the admin login is English with email and password, no Google, no sign-up, no reset link", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Admin sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
  await expect(page.getByRole("link")).toHaveCount(0); // no sign-up, forgot-password or provider link
  await expect(page.getByText(/google|sign up|register|forgot/i)).toHaveCount(0);
});

for (const path of ["/", "/salons", "/mfa", "/no-access"]) {
  test(`AUTH-09: no session at ${path} goes to the login page`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  });
}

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
  expect(h["content-security-policy"]).not.toMatch(/google|gstatic|accounts\./i); // TE-19: no third-party sign-in origins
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
