// Needs the local Supabase stack with Auth (pnpm db:start; E2E_STACK=1) and E2E_SUPABASE_URL / _ANON_KEY / _SERVICE_KEY
// (from `supabase status -o env`). The harness refuses any non-local project.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], seed: Parameters<typeof signInAs>[1]) => {
  const s = await signInAs(context, seed);
  cleanups.push(s.cleanup);
  return s;
};
const svc = () => createClient(process.env.E2E_SUPABASE_URL!, process.env.E2E_SUPABASE_SERVICE_KEY!, { auth: { persistSession: false } });
type Row = { actor_id: string; action: string; target_table?: string; target_id?: string; reason?: string; created_at?: string };
/** The log is append-only, so test rows stay; each test finds its own by a fresh actor id. */
const seed = async (rows: Row[]) => {
  const { error } = await svc().from("audit_log").insert(rows.map((r) => ({ actor_role: "super_admin", ...r })));
  if (error) throw error;
};
const SALON = randomUUID();

test("ADM-10: no edit or delete control, chain banner shown, and a direct update through the API is refused", async ({ page, context }) => {
  const s = await as(context, { role: "super_admin", aal: "aal2" });
  await seed([{ actor_id: s.userId, action: "salon_approved", target_table: "salons", target_id: SALON, reason: "adm-10 original" }]);
  await page.goto(`/audit?actor=${s.userId}`);
  await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Chain intact, checked");
  await expect(page.getByRole("button", { name: /edit|delete|remove/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /edit|delete|remove/i })).toHaveCount(0);
  // the database refuses an update by the super admin's own token
  const token = JSON.parse(Buffer.from((await context.cookies()).map((c) => c.value).join("").replace(/^base64-/, ""), "base64url").toString()).access_token as string;
  const r = await page.request.patch(`${process.env.E2E_SUPABASE_URL}/rest/v1/audit_log?actor_id=eq.${s.userId}`, {
    headers: { apikey: process.env.E2E_SUPABASE_ANON_KEY ?? "", Authorization: `Bearer ${token}`, Prefer: "return=representation" },
    data: { reason: "tampered" },
  });
  const body = r.ok() ? await r.json() : [];
  expect(body).toEqual([]);
  const { data } = await svc().from("audit_log").select("reason").eq("actor_id", s.userId);
  expect(data?.map((d) => d.reason)).toEqual(["adm-10 original"]);
});

for (const role of ["ops", "support", "finance"] as const) {
  test(`${role} cannot open the audit log`, async ({ page, context }) => {
    await as(context, { role, aal: "aal2" });
    await page.goto("/audit");
    await expect(page).toHaveURL(/\/no-access$/);
  });
}

test("time is shown in IST: 18:45 UTC reads 00:15 the next day; row shows actor, role, words, linked target, reason", async ({ page, context }) => {
  const s = await as(context, { role: "super_admin", aal: "aal2" });
  await seed([{ actor_id: s.userId, action: "salon_approved", target_table: "salons", target_id: SALON, reason: "documents match", created_at: "2026-12-14T18:45:00Z" }]);
  await page.goto(`/audit?actor=${s.userId}`);
  const row = page.getByRole("row").filter({ hasText: "documents match" });
  await expect(row).toContainText("15 Dec 2026, 00:15 IST");
  await expect(row).toContainText("E2E super_admin");
  await expect(row).toContainText("Super Admin");
  await expect(row).toContainText("Approved a salon");
  await expect(row.getByRole("link", { name: /Salon/ })).toHaveAttribute("href", `/salons/${SALON}`);
});

test("filters combine with AND; an unknown action shows its raw name", async ({ page, context }) => {
  const a = await as(context, { role: "super_admin", aal: "aal2" });
  const cust = randomUUID();
  await seed([
    { actor_id: a.userId, action: "phone_revealed", target_table: "profiles", target_id: cust, reason: "r-reveal" },
    { actor_id: a.userId, action: "salon_approved", target_table: "salons", target_id: SALON, reason: "r-approve" },
    { actor_id: a.userId, action: "brand_new_action", reason: "r-unknown" },
  ]);
  await page.goto(`/audit?actor=${a.userId}`);
  await expect(page.getByRole("row")).toHaveCount(4); // header + 3
  await expect(page.getByRole("row").filter({ hasText: "r-unknown" })).toContainText("brand_new_action");
  await page.getByLabel("Action").selectOption("phone_revealed");
  await page.getByLabel("Target type").selectOption("profiles");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByText("r-reveal")).toBeVisible();
  await expect(page.getByRole("link", { name: /Customer or admin profile/ })).toHaveAttribute("href", `/customers/${cust}`);
  // a conflicting target type leaves nothing: AND, not OR
  await page.getByLabel("Target type").selectOption("salons");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByText("No rows match these filters.")).toBeVisible();
});

test("25 per page with Next and Previous", async ({ page, context }) => {
  const s = await as(context, { role: "super_admin", aal: "aal2" });
  await seed(Array.from({ length: 27 }, (_, i) => ({ actor_id: s.userId, action: "customer_opened", reason: `page-row-${i}` })));
  await page.goto(`/audit?actor=${s.userId}`);
  await expect(page.getByRole("row")).toHaveCount(26);
  await expect(page.getByRole("link", { name: "Previous 25" })).toHaveCount(0);
  await page.getByRole("link", { name: "Next 25" }).click();
  await expect(page.getByRole("row")).toHaveCount(3); // header + 2 oldest
  await expect(page.getByRole("link", { name: "Next 25" })).toHaveCount(0);
  await page.getByRole("link", { name: "Previous 25" }).click();
  await expect(page.getByRole("row")).toHaveCount(26);
});

test("date range is in IST", async ({ page, context }) => {
  const s = await as(context, { role: "super_admin", aal: "aal2" });
  await seed([
    { actor_id: s.userId, action: "customer_opened", reason: "late-14th-ist", created_at: "2026-12-14T18:00:00Z" }, // 14 Dec 23:30 IST
    { actor_id: s.userId, action: "customer_opened", reason: "early-15th-ist", created_at: "2026-12-14T19:00:00Z" }, // 15 Dec 00:30 IST
  ]);
  await page.goto(`/audit?actor=${s.userId}&from=2026-12-15&to=2026-12-15`);
  await expect(page.getByText("early-15th-ist")).toBeVisible();
  await expect(page.getByText("late-14th-ist")).toHaveCount(0);
});

test("quick filter 'Phone reveals this week' shows a reveal with its reason; axe clean at 1366x768", async ({ page, context }) => {
  const s = await as(context, { role: "super_admin", aal: "aal2" });
  const reason = `asked us to call ${randomUUID()}`; // unique: the log is append-only, so earlier runs leave identical rows
  await seed([{ actor_id: s.userId, action: "phone_revealed", target_table: "profiles", target_id: randomUUID(), reason }]);
  await page.goto("/audit");
  await expectNoSeriousA11y(page);
  await page.getByRole("link", { name: "Phone reveals this week" }).click();
  await expect(page).toHaveURL(/action=phone_revealed/);
  await expect(page.getByText(reason)).toBeVisible();
  await expectNoSeriousA11y(page);
});
