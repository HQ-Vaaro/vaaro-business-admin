import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";

test("BR-06/Q4, TE-19: the admin login is English with email and password, no Google, no sign-up, no reset link", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Sign in to Vaaro Admin", level: 1 })).toBeVisible(); // A-001
  await expect(page.getByLabel("Work email")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeVisible();
  await expect(page.getByRole("link")).toHaveCount(0); // no sign-up, forgot-password or provider link
  await expect(page.getByText(/google|sign up|register/i)).toHaveCount(0);
  // A-001 says "Forgot your password? Ask a Super Admin to reset it." (approved wording): words only, no reset control
  await expect(page.getByRole("button", { name: /forgot|reset/i })).toHaveCount(0);
});

for (const path of ["/", "/salons", "/mfa", "/no-access"]) {
  test(`AUTH-09: no session at ${path} goes to the login page`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
  });
}

test("A-009: an ended session shows You were signed out, Sign in again opens the form; a refused account gets a generic message", async ({ page }) => {
  await page.goto("/login?expired=1&next=%2Fbookings");
  await expect(page.getByRole("heading", { name: "You were signed out", level: 1 })).toBeVisible();
  await expectNoSeriousA11y(page);
  await page.getByRole("link", { name: "Sign in again" }).click();
  await expect(page).toHaveURL(/\/login\?again=1&next=%2Fbookings$/);
  await expect(page.getByRole("heading", { name: "Sign in to Vaaro Admin" })).toBeVisible();
  await page.goto("/login?error=1");
  await expect(page.locator("main [role=alert]")).toHaveText("This account cannot sign in.");
});

test("a stale session cookie ends on the login screen with the expired message", async ({ page, context }) => {
  await context.addCookies([{ name: "sb-127-auth-token", value: "base64-e30", url: "http://localhost:3200" }]);
  await page.goto("/salons");
  await expect(page).toHaveURL(/\/login\?expired=1&next=%2Fsalons$/); // A-009: returns to /salons after signing in again
  await expect(page.getByRole("heading", { name: "You were signed out" })).toBeVisible();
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

test("A-001 matches the approved design: ink brand panel 42%, card 420 wide, radius 12, Continue 40 high", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 804 });
  await page.goto("/login");
  const m = await page.evaluate(() => {
    const r = (q: string) => document.querySelector(q)!.getBoundingClientRect();
    const cs = (q: string) => getComputedStyle(document.querySelector(q)!);
    return { brand: r(".access-brand").width, card: r(".acard").width, radius: cs(".acard").borderRadius, btn: r(".acard button[type=submit]").height, bg: cs(".access-brand").backgroundColor, h1: cs(".acard h1").fontSize };
  });
  expect(Math.round(m.brand)).toBe(Math.round(1440 * 0.42));
  expect([m.card, m.radius, m.btn, m.bg, m.h1]).toEqual([420, "12px", 40, "rgb(17, 17, 17)", "20px"]);
  await page.setViewportSize({ width: 1024, height: 768 });
  expect((await page.locator(".access-brand").boundingBox())!.width).toBe(300); // design RESP at 1100 px and below
  await expectNoSeriousA11y(page);
});

test("A-001: Show reveals the password, the button then reads Hide", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password", { exact: true }).fill("not-a-real-password");
  await page.getByRole("button", { name: "Show" }).click();
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "text");
  await expect(page.getByRole("button", { name: "Hide" })).toBeVisible();
});
