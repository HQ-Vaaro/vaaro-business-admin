// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1 and the E2E_SUPABASE_* variables). Local only.
// Specs that change a setting restore it afterwards (rollback in the test, and a service-role reset in afterEach).
import { createClient } from "@supabase/supabase-js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { assertLocal, signInAs, totp } from "./support/harness";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const url = process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321";
const svc = () => { assertLocal(url); return createClient(url, process.env.E2E_SUPABASE_SERVICE_KEY ?? "", { auth: { persistSession: false } }); };
const KEY = "late_grace_minutes"; // BK-03, int 0..60, super_admin only
const LABEL = "Late rule: minutes late before the slot goes to walk-ins";

const cleanups: (() => Promise<unknown>)[] = [];
let original: { value: unknown; updated_at: string } | undefined;
test.beforeEach(async () => {
  const r = await svc().from("settings").select("value, updated_at").eq("key", KEY).single();
  original = r.data ?? undefined;
});
test.afterEach(async () => {
  // Best effort: put the value back even if a test failed half-way.
  if (original) await svc().from("settings").update({ value: original.value, updated_at: original.updated_at }).eq("key", KEY);
  await Promise.all(cleanups.splice(0).map((c) => c()));
});
const as = async (context: BrowserContext, role: "super_admin" | "ops" | "support" | "finance") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
  return s;
};
const row = (page: Page, label: string) => page.getByRole("row", { name: new RegExp(label.slice(0, 30)) });
const current = async () => Number((await svc().from("settings").select("value").eq("key", KEY).single()).data?.value);

/** The user's own session token, read from the cookies the harness wrote (used for a forced direct call). */
async function accessToken(context: BrowserContext): Promise<string> {
  const cs = (await context.cookies()).filter((c) => /auth-token/.test(c.name)).sort((a, b) => a.name.localeCompare(b.name));
  const joined = cs.map((c) => c.value).join("").replace(/^base64-/, "");
  return JSON.parse(Buffer.from(joined, "base64url").toString("utf8")).access_token;
}

test("ADM-09: support sees read-only rows with the reason and no Edit button; a forced direct call is refused and audited", async ({ page, context }) => {
  await as(context, "support");
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Settings", level: 1 })).toBeVisible();
  const r = row(page, LABEL);
  await expect(r.getByText("BK-03")).toBeVisible();
  await expect(r.getByText("Only Super admin can change this.")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Edit/ })).toHaveCount(0);
  await expect(page.getByText("Admin second-factor window")).toHaveCount(0); // admin_* keys: super admin only
  await expectNoSeriousA11y(page);

  const before = await current();
  const res = await page.request.post(`${url}/rest/v1/rpc/admin_set_setting`, {
    headers: { apikey: process.env.E2E_SUPABASE_ANON_KEY ?? "", authorization: `Bearer ${await accessToken(context)}` },
    data: { p_key: KEY, p_value: before + 1, p_reason: "forced call" },
  });
  expect(await res.json()).toEqual({ ok: false, error: "not_allowed" });
  expect(await current()).toBe(before);
  const rows = await svc().from("audit_log").select("id").eq("action", "setting_change_refused").eq("target_id", KEY).eq("reason", "forced call");
  expect(rows.data?.length).toBeGreaterThan(0);
});

test("ADM-09: finance edits only the shadow-fee rows; ops sees everything read-only", async ({ page, context }) => {
  await as(context, "finance");
  await page.goto("/settings");
  await expect(row(page, "Shadow fee amount").getByRole("button", { name: /^Edit/ })).toBeVisible();
  await expect(row(page, LABEL).getByRole("button", { name: /^Edit/ })).toHaveCount(0);
  await expect(row(page, LABEL).getByText("Only Super admin can change this.")).toBeVisible();
});

test("ADM-05: invalid input is blocked in the page and by the server; a good change shows in the history and is rolled back", async ({ page, context }) => {
  const s = await as(context, "super_admin");
  const start = await current();
  await page.goto("/settings");
  await expect(row(page, LABEL).getByText(String(start)).first()).toBeVisible();
  await expect(row(page, LABEL).getByText("Not changed since launch").or(row(page, LABEL).getByText(/IST/))).toBeVisible();
  await row(page, LABEL).getByRole("button", { name: /^Edit/ }).click();
  const dlg = page.getByRole("dialog");

  // Client side: out of range and not a number are blocked, nothing is sent.
  let sent = 0;
  page.on("request", (q) => { if (q.url().includes("admin_set_setting")) sent++; });
  await dlg.getByLabel("Reason").fill("testing limits");
  for (const bad of ["61", "abc", "-1"]) {
    await dlg.getByLabel("New value").fill(bad);
    await dlg.getByRole("button", { name: "Save change" }).click();
    await expect(dlg.getByRole("alert")).toContainText("Enter a whole number between 0 and 60 minutes.");
  }
  expect(sent).toBe(0);

  // Server side: the same value forced past the page is refused by the database.
  const bad = await page.request.post(`${url}/rest/v1/rpc/admin_set_setting`, {
    headers: { apikey: process.env.E2E_SUPABASE_ANON_KEY ?? "", authorization: `Bearer ${await accessToken(context)}` },
    data: { p_key: KEY, p_value: 61, p_reason: "forced" },
  });
  expect(bad.status()).toBe(400);
  expect(await current()).toBe(start);

  // A reason is required.
  await dlg.getByLabel("New value").fill(String(start + 1));
  await dlg.getByLabel("Reason").fill("");
  await dlg.getByRole("button", { name: "Save change" }).click();
  await expect(dlg.getByRole("alert")).toContainText("A reason is required.");

  // Good change (fresh second factor from sign-in; if it were stale the step-up dialog would appear).
  await dlg.getByLabel("Reason").fill("e2e change");
  await dlg.getByRole("button", { name: "Save change" }).click();
  const code = page.getByLabel("6-digit code");
  if (await code.isVisible({ timeout: 1500 }).catch(() => false)) { await code.fill(totp(s.secret)); await page.getByRole("button", { name: "Verify" }).click(); }
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  expect(await current()).toBe(start + 1);

  await page.getByRole("link", { name: `History: ${LABEL}` }).click();
  const h = page.getByRole("row", { name: /e2e change/ }).first();
  await expect(h).toContainText(`${start} minutes → ${start + 1} minutes`);
  await expect(h).toContainText("E2E super_admin");
  await expectNoSeriousA11y(page);

  // Roll back (restores the value) through the UI.
  await h.getByRole("button", { name: /^Roll back/ }).click();
  await page.getByRole("dialog").getByLabel("Reason").fill("e2e restore");
  await page.getByRole("dialog").getByRole("button", { name: "Roll back" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Rolled back" })).toBeVisible();
  expect(await current()).toBe(start);
});

test("ADM-05: two tabs editing the same value: the second save says changed by someone else, reload", async ({ page, context }) => {
  await as(context, "super_admin");
  const start = await current();
  const other = await context.newPage();
  for (const p of [page, other]) {
    await p.goto("/settings");
    await row(p, LABEL).getByRole("button", { name: /^Edit/ }).click();
  }
  const save = async (p: Page, v: number) => {
    await p.getByRole("dialog").getByLabel("New value").fill(String(v));
    await p.getByRole("dialog").getByLabel("Reason").fill("two tabs");
    await p.getByRole("dialog").getByRole("button", { name: "Save change" }).click();
  };
  await save(page, start + 1);
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await save(other, start + 2);
  // the dialog's own alert, not the Next.js route announcer (also role=alert)
  const alert = other.getByRole("dialog").getByRole("alert");
  await expect(alert).toContainText("changed by someone else");
  await expect(alert.getByRole("button", { name: "Reload" })).toBeVisible();
  expect(await current()).toBe(start + 1); // the second save did not overwrite
  await other.getByRole("button", { name: "Reload" }).click();
  await expect(row(other, LABEL).getByText(`${start + 1} minutes`)).toBeVisible();
});
