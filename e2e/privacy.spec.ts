// Needs the local Supabase stack with the Auth API and the Edge Function admin-dpdp-export served by the local edge runtime
// (pnpm db:start; supabase functions serve; E2E_STACK=1). Local only. The lead runs it; builders do not run e2e in parallel.
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs, totp } from "./support/harness";
import { service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], role: "support" | "super_admin") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
  return s;
};
const uniq = () => Math.random().toString(36).replace(/[^a-z]/g, "").slice(0, 5).padEnd(5, "x");

/** A customer who can log in with email and password, and one request of the given kind, `hoursAgo` old. */
async function seedRequest(kind: "access" | "erasure", hoursAgo = 3) {
  const { db } = service();
  const tag = uniq();
  const email = `e2e-cust-${randomUUID()}@example.test`;
  const password = randomUUID();
  const u = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (u.error) throw u.error;
  const id = u.data.user.id;
  cleanups.push(async () => { await db.auth.admin.deleteUser(id); });
  const name = `Pq${tag} Tester`;
  const phone = `+9170000${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`;
  const p = await db.from("profiles").upsert({ id, full_name: name, phone });
  if (p.error) throw p.error;
  const r = await db.from("dpdp_requests").insert({
    user_id: id, kind, details: "Please help", created_at: new Date(Date.now() - hoursAgo * 3_600_000).toISOString(),
  }).select("id").single();
  if (r.error) throw r.error;
  cleanups.push(async () => { await db.from("dpdp_requests").delete().eq("id", r.data.id); }); // the list is oldest-first and paged, so leftovers hide new rows
  return { id, requestId: r.data.id, email, password, short: `Pq${tag} T.` };
}

/** The step-up dialog only appears when the second factor is no longer fresh. */
async function stepUpIfAsked(page: Page, secret: string) {
  const d = page.getByRole("dialog", { name: "Confirm it is you" });
  if (await d.isVisible({ timeout: 1500 }).catch(() => false)) {
    await d.getByLabel("6-digit code").fill(totp(secret));
    await d.getByRole("button", { name: "Verify" }).click();
  }
}
const row = (page: Page, short: string) => page.getByRole("row", { name: new RegExp(short.replace(".", "\\.")) });

test("DPDP-09: 5.5 days old shows Due soon, 7 days and 2 hours shows Overdue; oldest first; axe clean at 1366x768", async ({ page, context }) => {
  const soon = await seedRequest("access", 132);
  const late = await seedRequest("access", 7 * 24 + 2);
  const fresh = await seedRequest("access", 3);
  await as(context, "support");
  await page.goto("/privacy");
  await expect(row(page, soon.short)).toContainText("Due in 2 days");
  await expect(row(page, soon.short).getByText("Due soon", { exact: true })).toBeVisible();
  await expect(row(page, late.short)).toContainText("Overdue 1 day");
  await expect(row(page, fresh.short)).toContainText("Due in 7 days");
  await expect(row(page, fresh.short).getByText("Due soon", { exact: true })).toHaveCount(0);
  const names = (await page.locator("tbody th a").allTextContents()).filter((n) => [soon, late, fresh].some((s) => s.short === n));
  expect(names).toEqual([late.short, soon.short, fresh.short]);
  await expectNoSeriousA11y(page);
});

test("DPDP-05: support requests approval and cannot approve; super admin approves with a reason; execute stops the customer's login", async ({ page, context, browser }) => {
  const c = await seedRequest("erasure");
  const { anon } = service();
  expect((await anon.auth.signInWithPassword({ email: c.email, password: c.password })).error).toBeNull(); // the login works before
  const support = await as(context, "support");

  await page.goto(`/privacy/${c.requestId}`);
  await expect(page.getByRole("button", { name: "Approve erasure" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Execute erasure" })).toHaveCount(0);
  await expectNoSeriousA11y(page);
  await page.getByRole("button", { name: "Request erasure approval" }).click();
  await page.getByRole("button", { name: "Request approval" }).click();
  await expect(page.getByRole("status")).toContainText("Approval requested");
  await expect(page.getByText("Waiting for a super admin to approve")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve erasure" })).toHaveCount(0); // support cannot approve its own request

  const ctx2 = await browser.newContext();
  const boss = await signInAs(ctx2, { role: "super_admin", aal: "aal2" });
  cleanups.push(boss.cleanup, () => ctx2.close());
  const p2 = await ctx2.newPage();
  await p2.goto(`/privacy/${c.requestId}`);
  await p2.getByRole("button", { name: "Approve erasure" }).click();
  await p2.getByRole("button", { name: "Approve erasure" }).last().click();
  await expect(p2.locator("p[role=alert]")).toContainText("A reason is required"); // a reason is mandatory
  await p2.getByLabel("Reason").fill("Identity checked on the phone");
  await p2.getByRole("button", { name: "Approve erasure" }).last().click();
  await stepUpIfAsked(p2, boss.secret);
  await expect(p2.getByRole("status")).toContainText("Erasure approved");

  await page.reload();
  await page.getByRole("button", { name: "Execute erasure" }).click();
  await page.getByRole("button", { name: "Erase now" }).click();
  await stepUpIfAsked(page, support.secret);
  await expect(page.getByText("This request is closed.")).toBeVisible();
  const { db, anon: a2 } = service();
  expect((await db.from("dpdp_requests").select("status").eq("id", c.requestId).single()).data?.status).toBe("done");
  expect((await a2.auth.signInWithPassword({ email: c.email, password: c.password })).error).not.toBeNull(); // the login stopped
});

test("DPDP-04: an export shows the link once with the warning; the second within 24 h is refused in plain words", async ({ page, context }) => {
  const c = await seedRequest("access");
  const s = await as(context, "support");
  await page.goto(`/privacy/${c.requestId}`);
  const make = async () => {
    await page.getByRole("button", { name: "Create export" }).click();
    await page.getByLabel("Reason").fill("Access request received on the helpline");
    await page.getByRole("button", { name: "Create export" }).last().click();
    await stepUpIfAsked(page, s.secret);
  };
  await make();
  const region = page.getByRole("region", { name: "Export ready" });
  await expect(region).toBeVisible();
  await expect(region).toContainText("Do not paste in chat; send through the approved route");
  await expect(region).toContainText("The link works until");
  expect(await region.getByLabel("Export link").inputValue()).toMatch(/^https?:\/\//);
  await expect(region.getByRole("button", { name: "Copy link" })).toBeVisible();
  await expectNoSeriousA11y(page);

  await page.reload(); // shown once: it is gone
  await expect(page.getByRole("region", { name: "Export ready" })).toHaveCount(0);
  await make(); // the second export for the same person within 24 hours
  await expect(page.locator("dialog p[role=alert]")).toContainText("already made for this person in the last 24 hours");
  expect((await service().db.from("audit_log").select("id").eq("action", "dpdp_export_created").eq("target_id", c.id)).data).toHaveLength(1);
});

test("a request whose person is already erased is shown as erased with no erase or export button", async ({ page, context }) => {
  const c = await seedRequest("erasure", 10);
  const { db } = service();
  await db.from("profiles").update({ full_name: null, phone: null }).eq("id", c.id); // the stuck case the server flags
  await as(context, "support");
  await page.goto(`/privacy/${c.requestId}`);
  await expect(page.getByText("Already erased").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Execute erasure|Approve erasure|Create export/ })).toHaveCount(0);
  await expectNoSeriousA11y(page);
});
