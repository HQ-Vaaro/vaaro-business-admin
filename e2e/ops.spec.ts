// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). Local only. Specs that change data restore it in afterEach.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs } from "./support/harness";
import { removeSalon, seedSalon, service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { for (const c of cleanups.splice(0).reverse()) await c(); });
const as = async (context: Parameters<typeof signInAs>[0], role: "ops" | "support" | "finance" | "super_admin") => {
  const s = await signInAs(context, { role, aal: "aal2" });
  cleanups.push(s.cleanup);
};
const uniq = () => Math.random().toString(36).slice(2, 7);
const KEY = "queue_removed"; // a template nothing else in the specs touches

test("ADM-06: a rejected template shows as text with its blocked-message count; super admin updates it with a reason", async ({ page, context }) => {
  const { db } = service();
  const salon = await seedSalon({ name: `T${uniq()}`, status: "live" });
  cleanups.push(() => removeSalon(salon));
  cleanups.push(async () => { // restore: every language back to draft, our held message gone
    await db.from("message_outbox").delete().eq("salon_id", salon.id);
    await db.from("whatsapp_templates").update({ meta_status: "draft", meta_reason: null, checked_at: null, updated_by: null }).eq("key", KEY);
  });
  await db.from("whatsapp_templates").update({ meta_status: "rejected" }).eq("key", KEY).eq("language", "gu");
  const ins = await db.from("message_outbox").insert({ salon_id: salon.id, template: KEY, status: "held" });
  expect(ins.error).toBeNull();
  await as(context, "super_admin");
  await page.goto("/templates");
  const row = page.getByRole("row", { name: new RegExp(`^${KEY}`) });
  await expect(row.getByText("Rejected")).toBeVisible();
  await expect(row.getByText("blocked messages: 1")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: /^blocked messages: \d+$/ })).toBeVisible();
  await expectNoSeriousA11y(page);

  await page.getByLabel("Template").selectOption(KEY);
  await page.getByLabel("Language").selectOption("gu");
  await page.getByLabel("New status").selectOption("approved");
  await page.getByRole("button", { name: "Update status" }).click();
  await page.getByRole("dialog").getByLabel("Reason").fill("Meta dashboard shows approved");
  await page.getByRole("dialog").getByRole("button", { name: "Update", exact: true }).click();
  await expect(page.getByText("Status updated.")).toBeVisible();
  await expect(row.getByText("Rejected")).toHaveCount(0);
  const audit = await db.from("audit_log").select("reason").eq("action", "template_status_set").eq("target_id", `${KEY}/gu`).order("id", { ascending: false }).limit(1);
  expect(audit.data?.[0]?.reason).toContain("Meta dashboard shows approved");
});

test("ADM-07: the flags page lists no flags in the pilot and has no toggle", async ({ page, context }) => {
  await as(context, "ops");
  await page.goto("/flags");
  await expect(page.getByText("No feature flags are in use during the pilot.")).toBeVisible();
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(page.getByRole("switch")).toHaveCount(0);
  await expectNoSeriousA11y(page);
});

test("ADM-11: ops adds a city, assigns a synced area to it and deactivates it; each write asks for a reason", async ({ page, context }) => {
  const { db } = service();
  const city = `Testcity ${uniq()}`;
  const before = await db.from("areas").select("id").ilike("name", "Kalawad Road");
  const salon = await seedSalon({ name: `C${uniq()}`, status: "live" }); // area "Kalawad Road"
  cleanups.push(() => removeSalon(salon));
  cleanups.push(async () => { // restore: drop the city and any area this spec created
    if (!before.data?.length) await db.from("areas").delete().ilike("name", "Kalawad Road");
    else await db.from("areas").update({ city_id: null }).ilike("name", "Kalawad Road");
    await db.from("cities").delete().eq("name", city);
  });
  await as(context, "ops");
  await page.goto("/cities");
  await expect(page.getByRole("row", { name: /^Rajkot/ })).toBeVisible();
  await page.getByLabel("City name").fill(city);
  await page.getByRole("button", { name: "Add city", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Reason").fill("second city");
  await page.getByRole("dialog").getByRole("button", { name: "Add city" }).click();
  await expect(page.getByRole("row", { name: new RegExp(`^${city}`) })).toBeVisible();

  await page.getByRole("button", { name: "Sync areas from live salons" }).click();
  await page.getByRole("dialog").getByLabel("Reason").fill("new live salon");
  await page.getByRole("dialog").getByRole("button", { name: "Sync", exact: true }).click();
  const area = page.getByRole("row", { name: /^Kalawad Road/ });
  await expect(area).toBeVisible();
  await area.getByLabel("City for Kalawad Road").selectOption({ label: city });
  await area.getByRole("button", { name: /^Assign/ }).click();
  await page.getByRole("dialog").getByLabel("Reason").fill("belongs here");
  await page.getByRole("dialog").getByRole("button", { name: "Assign", exact: true }).click();
  await expect(page.getByRole("row", { name: /^Kalawad Road/ }).getByRole("cell", { name: city })).toBeVisible();

  await page.getByRole("row", { name: new RegExp(`^${city}`) }).getByRole("button", { name: /^Deactivate/ }).click();
  await page.getByRole("dialog").getByLabel("Reason").fill("paused");
  await page.getByRole("dialog").getByRole("button", { name: "Deactivate", exact: true }).click();
  await expect(page.getByRole("row", { name: new RegExp(`^${city}`) }).getByText("Inactive")).toBeVisible();
  await expectNoSeriousA11y(page);
});

test("role visibility: support and finance read templates and cities but see no write controls; ops cannot update a template", async ({ page, context }) => {
  await as(context, "support");
  await page.goto("/templates");
  await expect(page.getByRole("heading", { name: "WhatsApp templates" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Update status" })).toHaveCount(0);
  await page.goto("/cities");
  await expect(page.getByRole("button", { name: "Add city", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Sync areas from live salons" })).toHaveCount(0);
  await expectNoSeriousA11y(page);
  await context.clearCookies();
  await as(context, "finance");
  await page.goto("/templates");
  await expect(page.getByRole("heading", { name: "WhatsApp templates" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Templates" })).toBeVisible();
  await context.clearCookies();
  await as(context, "ops");
  await page.goto("/templates");
  await expect(page.getByText("Only a super admin can change a status.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Update status" })).toHaveCount(0);
});
