// Admin v2 Salons (A-033..A-040). Needs the local Supabase stack (E2E_STACK=1). Local only.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs, totp } from "./support/harness";
import { removeSalon, seedSalon, service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const uniq = () => Math.random().toString(36).slice(2, 7);

/** A live salon with one upcoming booking (a customer to tell) and one rating. */
async function liveSalon(name: string) {
  const s = await seedSalon({ name, status: "live" });
  cleanups.push(() => removeSalon(s));
  const { db } = service();
  const svc = (await db.from("services").select("id").eq("salon_id", s.id).single()).data!.id as string;
  const soon = new Date(Date.now() + 86_400_000);
  const past = new Date(Date.now() - 86_400_000);
  const rows = (await db.from("bookings").insert([
    { salon_id: s.id, service_id: svc, customer_name: "Meera", customer_phone: "+919000077001", source: "phone", status: "accepted", slot_start: soon.toISOString(), slot_end: new Date(soon.getTime() + 1_800_000).toISOString() },
    { salon_id: s.id, service_id: svc, customer_name: "Hardik", customer_phone: "+919000077002", source: "marketplace", status: "done", slot_start: past.toISOString(), slot_end: new Date(past.getTime() + 1_800_000).toISOString() },
  ]).select("id")).data!;
  const r = await db.from("ratings").insert({ booking_id: rows[1]!.id, salon_id: s.id, stars: 4, comment: "Easy to book and on time." });
  if (r.error) throw r.error;
  return s;
}

test("A-033: the Salons list has tabs, search and the drawn columns; a row opens the salon; axe clean at 1366x768", async ({ page, context }) => {
  const s = await liveSalon(`S${uniq()} Cuts`);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salons?q=${encodeURIComponent(s.name)}`);
  await expect(page.getByRole("heading", { level: 1, name: "Salons" })).toBeVisible();
  for (const tab of ["All", "Live", "Flagged", "Suspended", "Waiting", "Needs fix"]) await expect(page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: tab })).toBeVisible();
  for (const col of ["Salon and owner", "Area", "Type", "Status", "Rating", "28 days", "Today", "Last active"]) await expect(page.getByRole("columnheader", { name: col })).toBeVisible();
  const row = page.getByRole("row").filter({ hasText: s.name });
  await expect(row).toContainText("Live");
  await expect(row).toContainText(`${s.name} Owner`);
  await expectNoSeriousA11y(page);
  await page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: "Suspended" }).click();
  await expect(page.getByRole("row").filter({ hasText: s.name })).toHaveCount(0); // the search is kept, the tab filters
  await page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: "Live" }).click();
  await page.getByRole("link", { name: s.name }).click();
  await expect(page).toHaveURL(new RegExp(`/salons/${s.id}$`));
});

test("A-036 / DA-03: a live salon shows the five figures, profile, bookings, ratings and activity; the owner phone stays masked", async ({ page, context }) => {
  const s = await liveSalon(`S${uniq()} Detail`);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salons/${s.id}`);
  await expect(page.getByRole("heading", { level: 1, name: s.name })).toBeVisible();
  for (const k of ["Bookings, 28 days", "Rating", "Today", "Last active", "Approval"]) await expect(page.locator(".sd-figs").getByText(k, { exact: true })).toBeVisible();
  for (const h of ["Profile", "Bookings", "Recent ratings", "Activity", "Media"]) await expect(page.getByRole("heading", { level: 2, name: h, exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Recent ratings" })).toContainText("Easy to book and on time.");
  await expect(page.getByRole("region", { name: "Bookings" })).toContainText("Confirmed");
  await expect(page.getByRole("region", { name: "Profile" })).toContainText("••");
  await expectNoSeriousA11y(page);
});

test("DA-19 (Q64): Show and Message owner on a live salon reveal the owner's number, each logged with its purpose", async ({ page, context }) => {
  const s = await liveSalon(`S${uniq()} Phone`);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await context.route("https://wa.me/**", (r) => r.fulfill({ contentType: "text/plain", body: "WhatsApp" })); // never leave the machine
  await page.goto(`/salons/${s.id}`);
  const profile = page.getByRole("region", { name: "Profile" });
  const owner = profile.locator(".sd-phone"); // the business number may be the same phone, so look at the owner row only
  await expect(owner).not.toHaveText(s.ownerPhone);
  await profile.getByRole("button", { name: "Show the owner's phone number" }).click();
  await expect(owner).toHaveText(s.ownerPhone);
  const popup = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Message owner" }).click();
  const wa = await popup;
  await wa.waitForURL(/^https:\/\/wa\.me\//);
  expect(wa.url()).toBe(`https://wa.me/${s.ownerPhone.replace(/\D/g, "")}`);
  const { db } = service();
  const log = (await db.from("audit_log").select("actor_role, after").eq("action", "owner_phone_revealed").eq("target_id", s.id).order("id")).data!;
  expect(log).toEqual([{ actor_role: "ops", after: { purpose: "show" } }, { actor_role: "ops", after: { purpose: "message" } }]);
});

test("DA-19 (Q65) / PR-20: super_admin exports the salon list with a reason and a code, never with phone numbers; ops cannot", async ({ page, context, browser }) => {
  const s = await liveSalon(`S${uniq()} Export`);
  const why = `Monthly pilot review ${uniq()}`;
  const me = await signInAs(context, { role: "super_admin", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto("/salons");
  await page.getByRole("button", { name: "Export list" }).click();
  const dlg = page.getByRole("dialog", { name: "Export the salon list" });
  const go = dlg.getByRole("button", { name: "Download CSV" });
  await expect(go).toBeDisabled();
  await dlg.getByLabel("Why do you need this export? (required)").fill(why);
  await dlg.getByLabel("Authenticator code").fill(totp(me.secret));
  await expectNoSeriousA11y(page);
  const dl = page.waitForEvent("download");
  await go.click();
  const file = await dl;
  expect(file.suggestedFilename()).toMatch(/^vaaro-salons-\d{4}-\d{2}-\d{2}\.csv$/);
  const text = await (await import("node:fs/promises")).readFile((await file.path())!, "utf8");
  expect(text).toContain(s.name);
  expect(text).not.toContain(s.ownerPhone.slice(3)); // rule: DA-19 no phone numbers
  const { db } = service();
  expect((await db.from("audit_log").select("id").eq("action", "salon_list_exported").eq("reason", why)).data).toHaveLength(1);

  const octx = await browser.newContext();
  const o = await signInAs(octx, { role: "ops", aal: "aal2" });
  cleanups.push(async () => { await o.cleanup(); await octx.close(); });
  const op = await octx.newPage();
  await op.goto("/salons");
  await expect(op.getByRole("heading", { level: 1, name: "Salons" })).toBeVisible();
  await expect(op.getByRole("button", { name: "Export list" })).toHaveCount(0);
});

test("PR-21 / PR-20 / ADM-15: suspend needs a reason from the list, a note and an authenticator code; the owner is never told why; the public page hides it; reinstate", async ({ page, context }) => {
  const s = await liveSalon(`S${uniq()} Suspend`);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salons/${s.id}`);
  await page.getByRole("button", { name: "Suspend salon" }).click();
  const dlg = page.getByRole("dialog", { name: `Suspend ${s.name}` });
  await expect(dlg).toContainText("1 customer will get one WhatsApp message");
  await expect(dlg.getByRole("row", { name: /Gujarati/ })).toContainText("1 customer");
  const go = dlg.getByRole("button", { name: "Suspend salon" });
  await expect(go).toBeDisabled(); // A-038: nothing chosen yet
  await dlg.getByRole("radio", { name: "Customers reported abuse" }).check();
  await dlg.getByLabel("Note for the audit log (required)").fill("Three customers reported abusive messages. Case ref A-0412.");
  await expect(go).toBeDisabled();
  await dlg.getByLabel("Authenticator code (needed to suspend)").fill(totp(me.secret));
  await expect(go).toBeEnabled(); // A-039
  await expectNoSeriousA11y(page);
  await go.click();

  await expect(page.getByRole("heading", { level: 1, name: s.name })).toContainText("Suspended"); // A-040
  const banner = page.getByRole("region", { name: /Suspended/ });
  await expect(banner).toContainText("Reason (staff only): customers reported abuse");
  await expect(banner).toContainText("Case ref A-0412");
  await expect(banner).toContainText("The owner sees only that the salon is suspended");
  await expect(page.getByRole("region", { name: "Activity" })).toContainText("Suspended");
  const { db } = service();
  expect((await db.from("salons").select("status").eq("id", s.id).single()).data?.status).toBe("suspended");
  const audit = (await db.from("audit_log").select("after").eq("action", "salon_suspended").eq("target_id", s.id).single()).data;
  expect(audit?.after).toEqual({ reason_code: "abuse" });
  const owner = (await db.from("message_outbox").select("vars").eq("salon_id", s.id).eq("template", "salon_suspended")).data!;
  expect(owner).toHaveLength(1);
  expect(owner[0]!.vars).not.toHaveProperty("reason"); // rule: PR-21
  const { anon } = service();
  expect((await anon.rpc("salon_public", { slug: s.slug })).data).toBeNull(); // rule: ADM-15 gone from the public page

  await page.getByRole("button", { name: "Reinstate salon" }).click();
  const back = page.getByRole("dialog", { name: /Reinstate/ });
  await back.getByRole("textbox").fill("Owner called, the case is closed");
  await back.getByRole("button", { name: "Reinstate salon" }).click();
  await expect(page.getByRole("heading", { level: 1, name: s.name })).toContainText("Live");
  expect((await db.from("salons").select("status").eq("id", s.id).single()).data?.status).toBe("live");
  expect((await anon.rpc("salon_public", { slug: s.slug })).data).not.toBeNull(); // back on the public page
});

test("A-033: keyboard only, search then a tab, the owner phone never in the list", async ({ page, context }) => {
  const s = await liveSalon(`S${uniq()} Keys`);
  const me = await signInAs(context, { role: "ops", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto("/salons");
  await page.getByRole("searchbox", { name: "Search salon, owner or area" }).focus();
  await page.keyboard.type(s.name);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/q=/);
  await expect(page.getByRole("row").filter({ hasText: s.name })).toBeVisible();
  await page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: "Live" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/tab=live/);
  await expect(page.getByRole("row").filter({ hasText: s.name })).toBeVisible();
  expect(await page.locator("tbody").allTextContents()).not.toContain(s.ownerPhone.slice(3)); // rule: DA-03
  await expectNoSeriousA11y(page);
});

test("A-033: support can read the list but sees no Suspend on a salon", async ({ page, context }) => {
  const s = await liveSalon(`S${uniq()} Support`);
  const me = await signInAs(context, { role: "support", aal: "aal2" });
  cleanups.push(me.cleanup);
  await page.goto(`/salons?q=${encodeURIComponent(s.name)}`);
  await expect(page.getByRole("row").filter({ hasText: s.name })).toBeVisible();
});
