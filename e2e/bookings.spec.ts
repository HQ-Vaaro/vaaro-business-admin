// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). The lead runs this after merging; builders do not run it in parallel.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";
import { seedBooking, seedSixEvents } from "./support/bookings";
import { service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], role: "super_admin" | "ops" | "support" | "finance") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
  return s;
};

test("ADM-03: the timeline shows six events in order with IST times, masked phone, and writes an audit row", async ({ page, context }) => {
  const b = await seedBooking();
  await seedSixEvents(b.id);
  const s = await as(context, "support");
  await page.goto("/bookings");
  await page.getByLabel("Booking number").fill(b.id.slice(0, 8));
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.locator("tbody")).toContainText(b.customerLabel);
  await page.getByRole("link", { name: `Open booking ${b.id.slice(0, 8)}` }).click();
  await expect(page.locator(".timeline li strong")).toHaveText([
    "Created as requested", "requested to requested", "requested to accepted", "accepted to arrived", "arrived to done", "done to done",
  ]);
  await expect(page.locator(".timeline li").first()).toContainText("2026-12-09 09:30 IST"); // 04:00 UTC
  await expect(page.locator("#main").getByText(/^Marketplace/)).toBeVisible();
  expect(await page.content()).not.toContain("9000000001");
  const rows = await service().db.from("audit_log").select("id").eq("action", "booking_opened").eq("target_id", b.id).eq("actor_id", s.userId);
  expect(rows.data?.length).toBe(1);
  await expectNoSeriousA11y(page);
});

test("bookings: list page is accessible and small; a bad id is a 404", async ({ page, context }) => {
  await as(context, "support");
  const bytes: number[] = [];
  page.on("response", async (r) => { if (r.url().includes("/rest/v1/rpc/admin_find_bookings")) bytes.push((await r.body()).length); });
  await page.goto("/bookings?status=done");
  await expectNoSeriousA11y(page);
  expect(Math.max(0, ...bytes)).toBeLessThanOrEqual(50 * 1024);
  expect((await page.goto("/bookings/not-an-id"))?.status()).toBe(404);
});

test("bookings: finance has no access; ops has no booking_timeline capability today", async ({ page, context }) => {
  await as(context, "finance");
  await page.goto("/bookings");
  await expect(page).toHaveURL(/\/no-access$/);
  await context.clearCookies();
  await as(context, "ops");
  await page.goto("/bookings");
  await expect(page).toHaveURL(/\/no-access$/); // see the report: the database lets ops read, the capability row is missing
});
