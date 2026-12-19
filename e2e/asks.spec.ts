// Salon requests (PR-32, A-128..A-132). Needs the local Supabase stack at migration 127 (E2E_STACK=1). Local only, fake data.
import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";
import { removeSalon, seedSalon, service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const uniq = () => Math.random().toString(36).slice(2, 7);
const ok = <T extends { error: unknown }>(r: T) => { if (r.error) throw r.error; return r; };
const key = (name: string) => name.replace(/&/g, " and ").toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim(); // as ask_name_key()

/** One area with requests; each request gets `people` voices spread over days (oldest first). */
async function seedAsks(asks: { name: string; people: number; status?: string; daysAgo?: number }[]) {
  const { db } = service();
  const area = ok(await db.from("areas").insert({ name: `Zz Area ${uniq()}` }).select("id, name").single()).data!;
  const ids: string[] = [];
  for (const a of asks) {
    const id = randomUUID();
    ok(await db.from("salon_asks").insert({ id, slug: `${key(a.name).replace(/ /g, "-")}-${uniq()}`, name: a.name, name_key: key(a.name), area_id: area.id, status: a.status ?? "new" }));
    const start = Date.now() - (a.daysAgo ?? a.people) * 86_400_000;
    ok(await db.from("salon_ask_voices").insert(Array.from({ length: a.people }, (_, i) => ({
      ask_id: id, voter_key: `d:${randomUUID()}`, created_at: new Date(start + i * 86_400_000).toISOString(),
    }))));
    ids.push(id);
  }
  cleanups.push(async () => {
    await db.from("salon_asks").delete().eq("area_id", area.id); // voices and notes cascade
    await db.from("areas").delete().eq("id", area.id);
  });
  return { area: area.name as string, ids };
}

test("A-128 / PR-32: the list shows people, dates, status in words, a possible duplicate and the next step; search; nav badge; axe at 1366x768", async ({ page, context }) => {
  const t = uniq();
  const { area } = await seedAsks([{ name: `${t} Trims and Tales Unisex`, people: 4 }, { name: `${t} Trims and Tales`, people: 2 }, { name: `${t} Glow Lounge`, people: 1, status: "onboarding" }]);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto("/salon-requests");
  await expect(page.getByRole("heading", { level: 1, name: "Salon requests" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: /Salon requests/ })).toContainText(/\d/); // rule: PR-29 badge = New + Opt-out to confirm
  await page.getByRole("searchbox", { name: "Search salon or area" }).fill(t);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=/);
  for (const tab of ["All (3)", "New (2)", "Onboarding (1)", "Opt-out to confirm (0)"]) await expect(page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: tab })).toBeVisible();
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toContainText(`${t} Trims and Tales Unisex`); // most people first
  await expect(rows.first()).toContainText(area);
  await expect(rows.first().getByText("4", { exact: true })).toBeVisible();
  await expect(rows.first()).toContainText("New");
  await expect(rows.first()).toContainText("1 possible duplicate");
  await expect(rows.first()).toContainText("Visit the salon");
  await expect(page.locator("main")).not.toContainText(/\+91|\d{10}/); // rule: PR-32 never who asked or a phone
  await expectNoSeriousA11y(page);
  await page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: "Onboarding (1)" }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText(`${t} Glow Lounge`);
});

test("A-130 / A-132: detail shows people per day as a table, notes and status; merge the duplicate counts people once and is audited", async ({ page, context }) => {
  const t = uniq();
  const { ids } = await seedAsks([{ name: `${t} Trims and Tales Unisex`, people: 4 }, { name: `${t} Trims and Tales`, people: 3 }]);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salon-requests/${ids[0]}`);
  await expect(page.getByRole("heading", { level: 1, name: `${t} Trims and Tales Unisex` })).toBeVisible();
  await expect(page.getByRole("table", { name: /People asked per day/ }).locator("tbody td, thead th")).not.toHaveCount(0);
  await expect(page.getByRole("region", { name: "One possible duplicate" })).toContainText(`${t} Trims and Tales`);
  await expect(page.getByRole("region", { name: "One possible duplicate" })).toContainText("Merging makes 7 people");
  await expect(page.getByRole("region", { name: "What Admin never shows" })).toBeVisible();

  await page.getByRole("radio", { name: "Contacted" }).check(); // saves at once, audited
  await expect(page.getByRole("status").filter({ hasText: "Status saved" })).toBeVisible();
  await page.getByLabel("Add a field note").fill("Visited 17 Dec, owner thinking");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByRole("region", { name: "Field notes (staff only)" })).toContainText("Visited 17 Dec, owner thinking");

  await page.getByRole("button", { name: "Review the merge" }).click();
  const dlg = page.getByRole("dialog", { name: /Merge/ });
  await expect(dlg).toContainText("Keep this name");
  await expect(dlg).toContainText("7 people");
  await expectNoSeriousA11y(page);
  await dlg.getByRole("button", { name: "Merge requests" }).click();
  await expect(page.getByRole("region", { name: "Request" })).toContainText("7");
  await expect(page.getByRole("region", { name: "One possible duplicate" })).toHaveCount(0);
  const { db } = service();
  expect((await db.from("salon_asks").select("merged_into").eq("id", ids[1]!).single()).data?.merged_into).toBe(ids[0]);
  expect((await db.from("audit_log").select("action").eq("target_id", ids[0]!).in("action", ["admin_set_ask_status", "admin_merge_asks", "admin_add_ask_note"])).data!.length).toBe(3);
});

test("A-131: Joined needs a salon on Vaaro, then the page links to it", async ({ page, context }) => {
  const t = uniq();
  const { ids } = await seedAsks([{ name: `Hair Lounge ${t}`, people: 2 }]);
  const salon = await seedSalon({ name: `Hair Lounge ${t} Salon` }); // waiting in Salon approvals
  cleanups.push(() => removeSalon(salon));
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salon-requests/${ids[0]}`);
  await page.getByRole("radio", { name: "Joined" }).check();
  const pick = page.getByRole("searchbox", { name: "Which salon on Vaaro?" });
  await pick.fill(salon.name);
  await pick.press("Enter");
  await page.getByRole("button", { name: `Link ${salon.name}` }).click();
  await expect(page.getByRole("region", { name: /joined/ })).toContainText("told once in the app");
  await expect(page.getByRole("link", { name: "Open in Salon approvals" })).toHaveAttribute("href", `/salons/${salon.id}`);
});

test("PR-32 Q73: an owner's opt-out waits under its own tab; Admin confirms it or reopens the link", async ({ page, context }) => {
  const t = uniq();
  const { ids } = await seedAsks([{ name: `Cut Above ${t}`, people: 2, status: "opt_out_pending" }]);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salon-requests?status=opt_out_pending&q=${t}`);
  await expect(page.locator("tbody tr")).toContainText("Opt-out to confirm");
  await page.getByRole("link", { name: `Cut Above ${t}` }).click();
  await page.waitForURL(new RegExp(`/salon-requests/${ids[0]}$`));
  const banner = page.getByRole("region", { name: "The owner asked not to be listed" });
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Confirm the opt-out" }).click();
  await expect(page.getByRole("region", { name: "Request" })).toContainText("Not interested");
  const { db } = service();
  expect((await db.from("salon_asks").select("status").eq("id", ids[0]!).single()).data?.status).toBe("not_interested");
});

test("support and finance have no Salon requests", async ({ page, context }) => {
  const me = await signInAs(context, { role: "support", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto("/salon-requests");
  await expect(page).toHaveURL(/\/no-access$/);
});
