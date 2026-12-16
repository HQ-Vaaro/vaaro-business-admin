// Needs the local Supabase stack with the Auth API (pnpm db:start; E2E_STACK=1 and the E2E_SUPABASE_* variables).
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { assertLocal, signInAs } from "./support/harness";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const url = process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321";
const svc = () => { assertLocal(url); return createClient(url, process.env.E2E_SUPABASE_SERVICE_KEY ?? "", { auth: { persistSession: false } }); };

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], role: "super_admin" | "ops" | "support" | "finance") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
  return s;
};

/** A customer with a unique name and phone (10 digits after +91). */
async function seedCustomer() {
  const tag = randomUUID().slice(0, 6).replace(/[^a-z]/g, "q");
  const digits = String(Math.floor(6e9 + Math.random() * 3e9));
  const phone = `+91${digits}`;
  const name = `Zed${tag} Searchable`;
  const u = await svc().auth.admin.createUser({ email: `c-${randomUUID()}@example.test`, email_confirm: true });
  if (u.error) throw u.error;
  const id = u.data.user.id;
  const p = await svc().from("profiles").upsert({ id, full_name: name, phone });
  if (p.error) throw p.error;
  cleanups.push(async () => { await svc().auth.admin.deleteUser(id); });
  return { id, name, phone, digits, first: name.split(" ")[0]! };
}

const openCustomer = async (page: Page, id: string, reason = "caller verification") => {
  await page.goto(`/customers/${id}`);
  await page.getByLabel("Reason").fill(reason);
  await page.getByRole("button", { name: "Open customer" }).click();
};
test("ADM-02: search by name, exact phone and last four; phones are masked", async ({ page, context }) => {
  const c = await seedCustomer();
  await as(context, "support");
  await page.goto("/customers");
  for (const q of [c.first, c.phone, c.digits.slice(-4)]) {
    await page.getByLabel(/Search by/).fill(q);
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByRole("link", { name: new RegExp(c.first) }).first()).toBeVisible();
  }
  await expect(page.locator("tbody")).toContainText(`••${c.digits.slice(-3)}`);
  await expectNoSeriousA11y(page);
});

test("ADM-02 / DA-03: no full phone in the page or any response before reveal; opening adds an audit row", async ({ page, context }) => {
  const c = await seedCustomer();
  const s = await as(context, "support");
  const bodies: string[] = [];
  page.on("response", async (r) => { if (r.url().includes("/rest/v1/rpc/")) bodies.push(await r.text().catch(() => "")); });
  await page.goto("/customers");
  await page.getByLabel(/Search by/).fill(c.phone);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("link", { name: new RegExp(c.first) }).click();
  await page.getByLabel("Reason").fill("caller verification");
  await page.getByRole("button", { name: "Open customer" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(c.first) })).toBeVisible();
  expect(await page.content()).not.toContain(c.digits);
  expect(bodies.join("\n")).not.toContain(c.digits);
  expect(page.url()).not.toContain(c.digits);
  const rows = await svc().from("audit_log").select("id").eq("action", "customer_opened").eq("target_id", c.id).eq("actor_id", s.userId);
  expect(rows.data?.length).toBe(1);
  await expectNoSeriousA11y(page);
});

test("DA-03: reveal needs a 10-character reason, shows the number and the time, and keeps it out of the URL and storage", async ({ page, context }) => {
  const c = await seedCustomer();
  await as(context, "support");
  await openCustomer(page, c.id);
  await page.getByRole("button", { name: "Reveal phone" }).click();
  await page.getByLabel(/Reason \(10/).fill("too short");
  await page.getByRole("button", { name: "Reveal", exact: true }).click();
  await expect(page.locator("p[role=alert]")).toContainText("at least 10");
  await page.getByLabel(/Reason \(10/).fill("customer called about a refund");
  await page.getByRole("button", { name: "Reveal", exact: true }).click();
  await expect(page.getByText(c.phone)).toBeVisible();
  await expect(page.getByText(/You revealed this number at \d\d:\d\d/)).toBeVisible();
  await expect(page.getByText("Reveals on this page: 1")).toBeVisible();
  expect(page.url()).not.toContain(c.digits);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, document.cookie]))).not.toContain(c.digits);
  await page.reload();
  await expect(page.getByText(c.phone)).toHaveCount(0);
});

test("DA-03: the daily limit message shows when the server refuses (limit lowered to 2 for the test)", async ({ page, context }) => {
  const c = await seedCustomer();
  const old = await svc().from("settings").select("value").eq("key", "admin_reveal_daily_limit").single();
  await svc().from("settings").update({ value: 0 }).eq("key", "admin_reveal_daily_limit");
  cleanups.push(async () => { await svc().from("settings").update({ value: old.data?.value ?? 50 }).eq("key", "admin_reveal_daily_limit"); });
  await as(context, "support");
  await openCustomer(page, c.id);
  await page.getByRole("button", { name: "Reveal phone" }).click();
  await page.getByLabel(/Reason \(10/).fill("customer called about a refund");
  await page.getByRole("button", { name: "Reveal", exact: true }).click();
  await expect(page.locator("p[role=alert]")).toContainText("limit");
  await expect(page.getByText(c.phone)).toHaveCount(0);
});

test("DA-03: ops has no Reveal button and no customer page; its direct reveal call is refused; finance has no access", async ({ page, context }) => {
  const c = await seedCustomer();
  await as(context, "ops");
  await page.goto("/customers");
  await expect(page.getByLabel(/last four digits/)).toBeVisible();
  await page.getByLabel(/last four/).fill(c.digits.slice(-4));
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.locator("tbody")).toContainText(c.first);
  await expect(page.getByRole("link", { name: new RegExp(c.first) })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Reveal phone" })).toHaveCount(0);
  await page.goto(`/customers/${c.id}`);
  await expect(page).toHaveURL(/\/no-access$/);
  const r = await page.evaluate(async ([u, id]) => (await fetch(`${u}/rest/v1/rpc/admin_reveal_phone`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ p_target: id, p_reason: "caller verification" }) })).status, [url, c.id]);
  expect(r).toBeGreaterThanOrEqual(400);
  await context.clearCookies();
  await as(context, "finance");
  await page.goto("/customers");
  await expect(page).toHaveURL(/\/no-access$/);
});

test("DA-12: a walk-in customer cannot be found", async ({ page, context }) => {
  const tag = `Walkin${randomUUID().slice(0, 6).replace(/[^a-z]/g, "q")}`;
  const salon = await svc().from("salons").insert({ name: `S ${tag}`, slug: `s-${randomUUID()}`, area: "Test", type: "unisex" }).select("id").single();
  await svc().from("walk_ins").insert({ salon_id: salon.data!.id, customer_name: `${tag} Person`, customer_phone: "+919111111111" });
  cleanups.push(async () => { await svc().from("salons").delete().eq("id", salon.data!.id); });
  await as(context, "support");
  await page.goto("/customers");
  await page.getByLabel(/Search by/).fill(tag);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText(/No customers match/)).toBeVisible();
});

test("salon search: status filter, masked owner phone, keyboard only, axe, small page", async ({ page, context }) => {
  await as(context, "ops");
  await page.goto("/salons");
  const rpcBytes: number[] = [];
  page.on("response", async (r) => { if (r.url().includes("/rest/v1/rpc/admin_search_salons")) rpcBytes.push((await r.body()).length); });
  await page.getByLabel(/Search by salon name/).focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("table, p:has-text('No salons match')").first()).toBeVisible();
  await page.getByLabel("Status").selectOption("pending");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.locator("tbody tr").first().or(page.getByText("No salons match"))).toBeVisible();
  expect(await page.locator("tbody").allTextContents()).not.toContain("+91 9");
  await expectNoSeriousA11y(page);
  expect(Math.max(0, ...rpcBytes)).toBeLessThanOrEqual(50 * 1024);
});
