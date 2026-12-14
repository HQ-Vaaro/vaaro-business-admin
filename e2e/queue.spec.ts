// Needs the local Supabase stack with Edge Functions served (pnpm db:start, supabase functions serve; E2E_STACK=1). Local only.
import { gzipSync } from "node:zlib";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";
import { removeSalon, seedSalon, service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], role: "ops" | "support" | "super_admin") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
  return s;
};
const salon = async (o: Parameters<typeof seedSalon>[0]) => {
  const s = await seedSalon(o);
  cleanups.push(() => removeSalon(s));
  return s;
};
const uniq = () => Math.random().toString(36).slice(2, 7);
const approveFlow = async (page: Page) => {
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Yes, approve" }).click();
};

test("ADM-01: oldest first, Overdue has text, owner phone and Call link, axe clean at 1366x768", async ({ page, context }) => {
  const tag = uniq();
  const [a, b, c] = [await salon({ name: `Q${tag} newest`, hoursAgo: 2 }), await salon({ name: `Q${tag} oldest`, hoursAgo: 24 * 9 }), await salon({ name: `Q${tag} middle`, hoursAgo: 30 })];
  await as(context, "ops");
  await page.goto("/queue");
  const names = await page.locator("tbody th a").allTextContents();
  const mine = names.filter((n) => n.startsWith(`Q${tag}`));
  expect(mine).toEqual([`Q${tag} oldest`, `Q${tag} middle`, `Q${tag} newest`]);
  await expect(page.getByRole("row", { name: new RegExp(`Q${tag} oldest`) }).getByText("Overdue")).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(`Q${tag} newest`) }).getByText("Overdue")).toHaveCount(0);
  await expectNoSeriousA11y(page);
  await page.getByRole("link", { name: `Q${tag} oldest` }).click();
  await expect(page.getByRole("heading", { name: `Q${tag} oldest` })).toBeVisible();
  await expect(page.getByRole("region", { name: "Owner" }).getByText(b.ownerPhone)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Call/ })).toHaveAttribute("href", `tel:${b.ownerPhone}`);
  await expectNoSeriousA11y(page);
  expect([a, c].length).toBe(2);
});

test("ADM-14: Show proof issues one link (300 s), shows the image, one audit row per open", async ({ page, context }) => {
  const s = await salon({ name: `P${uniq()}` });
  await as(context, "ops");
  // The local edge runtime signs with its internal host (http://kong:8000); the browser (and the CSP) only know the public API URL.
  // Only the host of the signed link is rewritten; the Edge Function itself still runs for real.
  await page.route("**/functions/v1/admin-proof-link", async (route) => {
    const res = await route.fetch();
    const j = await res.json().catch(() => null);
    if (j?.url) j.url = j.url.replace("http://kong:8000", process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321");
    await route.fulfill({ response: res, json: j ?? undefined, body: j ? undefined : await res.body() });
  });
  await page.goto(`/salons/${s.id}`);
  await expect(page.locator("img.proof-file")).toHaveCount(0); // nothing is requested before the click
  const resp = page.waitForResponse((r) => r.url().includes("/functions/v1/admin-proof-link"));
  await page.getByRole("button", { name: /Show proof/ }).click();
  const body = await (await resp).json();
  expect(body.expires_in).toBe(300); // no test override exists: expiry is asserted by value
  await expect(page.getByText("Link valid for 5 minutes")).toBeVisible();
  await expect(page.locator("img.proof-file")).toBeVisible();
  const { db } = service();
  const rows = await db.from("audit_log").select("id").eq("action", "proof_link_issued").eq("target_id", s.proofId);
  expect(rows.data).toHaveLength(1);
  await page.getByRole("button", { name: /Hide proof/ }).click();
  await page.getByRole("button", { name: /Show proof/ }).click();
  await expect(page.locator("img.proof-file")).toBeVisible();
  expect((await db.from("audit_log").select("id").eq("action", "proof_link_issued").eq("target_id", s.proofId)).data).toHaveLength(2);
});

test("ONB-10: approve with a confirm dialog; outbox gets approval_done; keyboard only", async ({ page, context }) => {
  const s = await salon({ name: `A${uniq()}` });
  await as(context, "ops");
  await page.goto(`/salons/${s.id}`);
  await page.getByRole("button", { name: "Approve" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Approve this salon?" })).toBeVisible();
  await page.keyboard.press("Enter"); // focus starts on the confirm button
  await expect(page.getByRole("status")).toContainText("Approved");
  const { db } = service();
  expect((await db.from("salons").select("status").eq("id", s.id).single()).data?.status).toBe("approved");
  expect((await db.from("message_outbox").select("id").eq("salon_id", s.id).eq("template", "approval_done")).data).toHaveLength(1);
});

test("ONB-11: reject needs a reason in the UI; with a reason the outbox needs_fix carries it", async ({ page, context }) => {
  const s = await salon({ name: `R${uniq()}` });
  await as(context, "ops");
  await page.goto(`/salons/${s.id}`);
  await page.getByRole("button", { name: "Reject" }).click();
  await page.getByRole("button", { name: "Reject application" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("A reason is required");
  expect((await service().db.from("salons").select("status").eq("id", s.id).single()).data?.status).toBe("pending");
  await page.getByRole("button", { name: /shop-front photo is not clear/ }).click(); // a chip only fills the box
  await page.getByLabel("Reason").fill("Front photo is blurry, please upload again");
  await page.getByRole("button", { name: "Reject application" }).click();
  await expect(page.getByRole("status")).toContainText("Rejected");
  const out = await service().db.from("message_outbox").select("vars").eq("salon_id", s.id).eq("template", "needs_fix");
  expect(JSON.stringify(out.data)).toContain("Front photo is blurry");
});

test("a second action on a decided application says so and reloads", async ({ page, context }) => {
  const s = await salon({ name: `D${uniq()}` });
  await as(context, "ops");
  const other = await context.newPage();
  await page.goto(`/salons/${s.id}`);
  await other.goto(`/salons/${s.id}`);
  await approveFlow(page);
  await expect(page.getByRole("status")).toContainText("Approved");
  await approveFlow(other);
  await expect(other.locator("p[role=alert]")).toContainText("This application was already reviewed");
  await expect(other.getByRole("button", { name: "Approve" })).toHaveCount(0); // reloaded: no longer pending
});

test("after a decision the next waiting salon is offered", async ({ page, context }) => {
  const tag = uniq();
  const first = await salon({ name: `N${tag} first`, hoursAgo: 5000 }); // oldest of all pending, so it is the "next" one
  const second = await salon({ name: `N${tag} second`, hoursAgo: 4999 });
  await as(context, "ops");
  await page.goto(`/salons/${second.id}`);
  await approveFlow(page);
  await expect(page.getByRole("link", { name: "Open the next waiting salon" })).toHaveAttribute("href", /\/salons\/[0-9a-f-]{36}$/);
  expect(first.id).not.toBe(second.id);
});

test("ADM-15: suspend hides the salon from the public page, unsuspend brings it back", async ({ page, context }) => {
  const s = await salon({ name: `S${uniq()}`, status: "live" });
  await as(context, "ops");
  const { anon } = service();
  expect((await anon.rpc("salon_public", { slug: s.slug })).data).not.toBeNull();
  await page.goto(`/salons/${s.id}`);
  await page.getByRole("button", { name: "Suspend", exact: true }).click();
  await page.getByLabel("Reason").fill("Fake listing");
  await page.getByRole("button", { name: "Suspend salon" }).click();
  await expect(page.getByRole("status")).toContainText("Suspended");
  expect((await anon.rpc("salon_public", { slug: s.slug })).data).toBeNull();
  await page.getByRole("button", { name: "Unsuspend", exact: true }).click();
  await page.getByLabel("Reason").fill("Checked, all fine");
  await page.getByRole("button", { name: "Unsuspend salon" }).click();
  await expect(page.getByRole("status")).toContainText("Unsuspended");
  expect((await anon.rpc("salon_public", { slug: s.slug })).data).not.toBeNull();
});

test("support role: /queue and a salon page go to no-access", async ({ page, context }) => {
  const s = await salon({ name: `X${uniq()}` });
  await as(context, "support");
  for (const path of ["/queue", `/salons/${s.id}`]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/no-access$/);
  }
});

test("TE-06: first loads stay small (document ≤50 KB, route JS ≤150 KB gzip)", async ({ page, context }) => {
  const s = await salon({ name: `Z${uniq()}` });
  await as(context, "ops");
  for (const path of ["/queue", `/salons/${s.id}`]) {
    let js = 0;
    let doc = 0;
    page.on("response", async (r) => {
      const u = r.url();
      if (u.endsWith(path) || u.includes(`${path}?`)) doc = (await r.body().catch(() => Buffer.alloc(0))).length;
      if (/\/_next\/static\/.*\.js/.test(u)) js += gzipSync(await r.body().catch(() => Buffer.alloc(0))).length;
    });
    await page.goto(path, { waitUntil: "networkidle" });
    page.removeAllListeners("response");
    expect(doc).toBeLessThan(50 * 1024); // server-side RPC payloads are inside this document
    expect(js).toBeLessThan(150 * 1024);
  }
});
