// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). A-011 dashboard of the approved Admin v2 design (TE-21).
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";
import { removeSalon, seedSalon } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });

test("A-011 / ADM-01: the oldest waiting salon heads the review ticket and Review next free opens it; axe clean at 1366x768", async ({ page, context }) => {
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
  await ticket.getByRole("link", { name: "Review next free" }).click();
  await expect(page).toHaveURL(new RegExp(`/salons/${salon.id}$`));
});

test("A-011: KPIs and the chart without a backend say so in text; the bell target is on the page", async ({ page, context }) => {
  const s = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(s.cleanup);
  const salon = await seedSalon({ name: `Dash ${Date.now()}`, status: "live" });
  cleanups.push(() => removeSalon(salon));
  await page.goto("/");
  await expect(page.getByText("Not connected yet").first()).toBeVisible(); // TODO(BACKEND-NEEDS N-03)
  await expect(page.locator("#needs-you")).toHaveCount(1); // the bell's target
});
