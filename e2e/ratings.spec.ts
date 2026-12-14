// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). The lead runs this after merging; builders do not run it in parallel.
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { localEnv, signInAs } from "./support/harness";
import { seedBooking } from "./support/bookings";
import { service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], role: "super_admin" | "ops" | "support" | "finance") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
  return s;
};
/** What the public salon page reads: the visible rating count for a slug, as an anonymous visitor. */
async function publicCount(slug: string) {
  const { url, anon } = localEnv();
  const r = await createClient(url, anon, { auth: { persistSession: false } }).rpc("salon_public", { slug });
  return (r.data as { rating_count: number }).rating_count;
}

test("RAT-08: support hides a rating, the public salon page drops it, the audit row has the reason; unhide restores it", async ({ page, context }) => {
  const b = await seedBooking({ stars: 1, comment: "Rude owner RATING-TEST" });
  expect(await publicCount(b.salon.slug)).toBe(1);
  const s = await as(context, "support");
  await page.goto(`/ratings?salon=${b.salon.id}`);
  await expect(page.getByText("Rude owner RATING-TEST")).toBeVisible();
  await expectNoSeriousA11y(page);
  await page.getByRole("button", { name: `Hide rating by ${b.customerLabel}` }).click();
  await page.getByRole("button", { name: "Hide rating", exact: true }).click();
  await expect(page.locator("dialog p[role=alert]")).toContainText("reason");
  await page.getByLabel("Reason").fill("Abusive language, reported by the salon");
  await page.getByRole("button", { name: "Hide rating", exact: true }).click();
  await expect(page.getByText("Hidden", { exact: true })).toBeVisible();
  expect(await publicCount(b.salon.slug)).toBe(0);
  const audit = await service().db.from("audit_log").select("reason, actor_id").eq("action", "rating_hidden").eq("target_id", b.ratingId!);
  expect(audit.data).toEqual([{ reason: "Abusive language, reported by the salon", actor_id: s.userId }]);
  await page.getByRole("button", { name: `Unhide rating by ${b.customerLabel}` }).click();
  await page.getByLabel("Reason").fill("Reviewed again, it is fair");
  await page.getByRole("button", { name: "Unhide rating", exact: true }).click();
  await expect(page.getByText("Visible", { exact: true })).toBeVisible();
  expect(await publicCount(b.salon.slug)).toBe(1);
});

test("RAT-06 / RAT-07: the Needs review list says salons are never hidden automatically; axe clean", async ({ page, context }) => {
  await as(context, "support");
  await page.goto("/ratings");
  await expect(page.getByText(/never hidden or suspended automatically/)).toBeVisible();
  await expectNoSeriousA11y(page);
});

test("ratings: ops and finance have no access to the page, and the database refuses ops a direct hide", async ({ page, context }) => {
  const b = await seedBooking({ stars: 2 });
  await as(context, "ops");
  await page.goto("/ratings");
  await expect(page).toHaveURL(/\/no-access$/);
  const { url } = localEnv();
  const status = await page.evaluate(async ([u, id]) => (await fetch(`${u}/rest/v1/rpc/admin_set_rating_hidden`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ p_rating: id, p_hidden: true, p_reason: "nope" }) })).status, [url, b.ratingId!]);
  expect(status).toBeGreaterThanOrEqual(400);
  const row = await service().db.from("ratings").select("hidden").eq("id", b.ratingId!).single();
  expect(row.data?.hidden).toBe(false);
  await context.clearCookies();
  await as(context, "finance");
  await page.goto("/ratings");
  await expect(page).toHaveURL(/\/no-access$/);
});
