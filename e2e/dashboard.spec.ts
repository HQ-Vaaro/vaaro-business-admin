// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). A-011 dashboard of the approved Admin v2 design (TE-21).
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";
import { removeSalon, seedSalon } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });

test("A-011 / ADM-01 / PR-28: the oldest waiting salon heads the review ticket and Review next free opens it; axe clean at 1366x768", async ({ page, context }) => {
  const s = await signInAs(context, { role: "super_admin", aal: "aal2" });
  cleanups.push(s.cleanup);
  const salon = await seedSalon({ name: `Dash ${Date.now()}`, hoursAgo: 24 * 30 }); // older than any other waiting salon
  cleanups.push(() => removeSalon(salon));
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  const ticket = page.getByRole("region", { name: "Waiting for review" });
  await expect(ticket.getByRole("link", { name: new RegExp(salon.name) })).toBeVisible();
  await expect(page.getByRole("region", { name: "Also needs you" })).toBeVisible();
  await expectNoSeriousA11y(page);
  await ticket.getByRole("button", { name: "Review next free" }).click(); // PR-28: the database picks the oldest free one
  await expect(page).toHaveURL(new RegExp(`/salons/${salon.id}$`));
});

test("A-011 / PR-24: the week's figures come from admin_dashboard_week: KPIs, both funnels, the bell target", async ({ page, context }) => {
  const s = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(s.cleanup);
  const salon = await seedSalon({ name: `Dash ${Date.now()}`, status: "live" });
  cleanups.push(() => removeSalon(salon));
  await page.goto("/");
  const kpi = (label: string) => page.locator(".ktile").filter({ hasText: label }).locator(".ktile-n");
  await expect(kpi("Weekly active salons")).toHaveText(/^\d+$/);
  await expect(kpi("Repeat rate (28 days)")).toHaveText(/^\d+%$/);
  await expect(kpi("Bookings and walk-ins")).toHaveText(/^\d+$/);
  await expect(page.locator(".ktile").filter({ hasText: "Weekly active salons" })).toContainText(/of \d+ live/);
  const onboarding = page.getByRole("region", { name: "Salon onboarding, pilot to date" });
  for (const step of ["Started sign-up", "Sent for review", "Approved", "Live now", "Requests sent", "Accepted", "Visit done"]) await expect(onboarding.getByText(step)).toBeVisible();
  await expect(page.locator("#needs-you")).toHaveCount(1); // the bell's target
});

test("PR-29: the bell and the Salon approvals badge count salons waiting on ops", async ({ page, context }) => {
  const s = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(s.cleanup);
  const salon = await seedSalon({ name: `Bell ${Date.now()}`, hoursAgo: 2 });
  cleanups.push(() => removeSalon(salon));
  await page.goto("/");
  await expect(page.getByRole("link", { name: /^Notifications: \d+ waiting on you$/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Salon approvals \d+/ })).toBeVisible();
});

test("FE-10: the Pilot mode chip shows while the rewards layer is off", async ({ page, context }) => {
  const s = await signInAs(context, { role: "super_admin", aal: "aal2" });
  cleanups.push(s.cleanup);
  await page.goto("/");
  await expect(page.locator(".bar .tchip", { hasText: "Pilot mode" })).toBeVisible();
});
