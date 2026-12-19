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
// rule: PR-06 the 4 required checks turn Approve on (A-026); the dialog confirms (A-029)
const tickRequired = async (page: Page) => {
  for (const c of ["Shop-front photo shows", "Proof is readable", "Area and type match", "Services and prices look"]) await page.getByRole("checkbox", { name: new RegExp(c) }).check();
};
const approveFlow = async (page: Page) => {
  await tickRequired(page);
  await page.locator(".dbar").getByRole("button", { name: "Approve and go live" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Approve and go live" }).click();
};

test("ADM-01 / DA-03 / DA-19: oldest first, Overdue has text; the owner phone is masked, each reveal is logged; Call link; axe clean at 1366x768", async ({ page, context }) => {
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
  const owner = page.getByRole("region", { name: "Owner" });
  await expect(owner.getByText(b.ownerPhone)).toHaveCount(0); // masked until asked (DA-03)
  await expect(owner.getByText(/Each view is written to the audit log with your name/)).toBeVisible();
  await owner.getByRole("button", { name: "Show number" }).click();
  await expect(owner.getByText(b.ownerPhone)).toBeVisible();
  const views = await service().db.from("audit_log").select("action").eq("action", "owner_phone_revealed").eq("target_id", b.id);
  expect(views.data?.length).toBe(1); // rule: DA-19 each view logged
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

test("ONB-10 / PR-06: Approve stays off until the 4 required checks; the confirm makes the salon live and queues approval_done; keyboard only", async ({ page, context }) => {
  const s = await salon({ name: `A${uniq()}` });
  await as(context, "ops");
  await page.goto(`/salons/${s.id}`);
  const go = page.locator(".dbar").getByRole("button", { name: "Approve and go live" });
  await expect(go).toBeDisabled();
  await expect(page.getByText("4 required checks left")).toBeVisible();
  await page.getByRole("checkbox", { name: /Shop-front photo shows/ }).focus();
  for (let i = 0; i < 4; i++) { await page.keyboard.press("Space"); await page.keyboard.press("Tab"); }
  await expect(page.getByText("4 of 4 required")).toBeVisible();
  await go.focus();
  await page.keyboard.press("Enter");
  const dlg = page.getByRole("dialog", { name: `Approve ${s.name}?` });
  await expect(dlg).toContainText("live straight away");
  await expect(dlg.getByRole("button", { name: "Back to review" })).toBeFocused(); // the safe choice has focus (A-029)
  await expectNoSeriousA11y(page);
  await dlg.getByRole("button", { name: "Approve and go live" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Approved" })).toContainText(`${s.name} is live`);
  const { db } = service();
  expect((await db.from("salons").select("status").eq("id", s.id).single()).data?.status).toBe("live"); // migration 104: straight to live
  expect((await db.from("message_outbox").select("id").eq("salon_id", s.id).eq("template", "approval_done")).data).toHaveLength(1);
});

test("ONB-11 / PR-06: reject needs a reason from the list, previewed in gu/en/hi; the owner gets it in their language; the staff note stays staff-only", async ({ page, context }) => {
  const s = await salon({ name: `R${uniq()}` });
  await as(context, "ops");
  await page.goto(`/salons/${s.id}`);
  await page.getByRole("button", { name: "Reject with reason" }).click();
  const dlg = page.getByRole("dialog", { name: `Reject ${s.name}` });
  await expect(dlg.getByRole("button", { name: "Send rejection" })).toBeDisabled();
  await dlg.getByRole("checkbox", { name: /Shop-front photo is unclear or dark/ }).check();
  await dlg.getByRole("checkbox", { name: /Shop proof is not readable/ }).check();
  await expect(dlg.locator(".wa-bubble")).toContainText("મંજૂરી પહેલાં એક વસ્તુ સુધારવી છે"); // Gujarati first (the pilot's language)
  await dlg.getByRole("radio", { name: "English" }).check();
  await expect(dlg.locator(".wa-bubble")).toContainText("One thing to fix before we approve: the shop-front photo is unclear or dark");
  await dlg.getByLabel("Note for the team (optional)").fill("Called the owner, they will reshoot");
  await expectNoSeriousA11y(page);
  await dlg.getByRole("button", { name: "Send rejection" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Rejected" })).toBeVisible();
  const out = await service().db.from("message_outbox").select("vars").eq("salon_id", s.id).eq("template", "needs_fix").single();
  expect((out.data?.vars as { reason_codes: string[] }).reason_codes).toEqual(["photo_unclear", "proof_unreadable"]);
  expect(JSON.stringify(out.data)).not.toContain("reshoot");
  const row = await service().db.from("salons").select("rejection_reason").eq("id", s.id).single();
  expect(row.data?.rejection_reason).toContain("દુકાનના આગળના ભાગનો ફોટો"); // the owner's language (gu by default)
});

test("a second action on a decided application says so and reloads", async ({ page, context }) => {
  const s = await salon({ name: `D${uniq()}` });
  await as(context, "ops");
  const other = await context.newPage();
  await page.goto(`/salons/${s.id}`);
  await other.goto(`/salons/${s.id}`);
  await approveFlow(page);
  await expect(page.getByRole("status").filter({ hasText: "Approved" })).toBeVisible();
  await approveFlow(other);
  await expect(other.locator("main [role=alert]").first()).toContainText("This application was already reviewed");
  await expect(other.getByRole("button", { name: "Approve and go live" })).toHaveCount(0); // reloaded: no longer pending
});

test("PR-28: after a decision Review next free opens another waiting salon", async ({ page, context }) => {
  const tag = uniq();
  await salon({ name: `N${tag} first`, hoursAgo: 5000 }); // the oldest waiting salon, so next free has one to open
  const second = await salon({ name: `N${tag} second`, hoursAgo: 4999 });
  await as(context, "ops");
  await page.goto(`/salons/${second.id}`);
  await approveFlow(page);
  await page.getByRole("link", { name: "Review next free" }).click();
  await expect(page).toHaveURL(/\/salons\/[0-9a-f-]{36}$/);
  expect(page.url()).not.toContain(second.id);
});

test("PR-28: a second reviewer sees the lock, decisions are off, Take over needs a reason and is audited; the first reviewer is then refused", async ({ page, context, browser }) => {
  const s = await salon({ name: `L${uniq()}` });
  await as(context, "ops");
  await page.goto(`/salons/${s.id}`); // ops 1 opens: holds the lock
  await expect(page.locator(".lockbar.warn")).toHaveCount(0);
  const ctx2 = await browser.newContext();
  const b = await signInAs(ctx2, { role: "super_admin", aal: "aal2" });
  cleanups.push(async () => { await b.cleanup(); await ctx2.close(); });
  const p2 = await ctx2.newPage();
  await p2.goto(`/salons/${s.id}`);
  await expect(p2.getByRole("heading", { name: /E2E ops is reviewing this salon \(opened/ })).toBeVisible();
  await expect(p2.getByRole("button", { name: "Approve and go live" })).toHaveCount(0);
  await expect(p2.getByRole("button", { name: "Reject with reason" })).toHaveCount(0);
  await expectNoSeriousA11y(p2);
  await p2.getByRole("button", { name: "Take over to decide" }).click();
  const dlg = p2.getByRole("dialog", { name: "Take over from E2E ops?" });
  await dlg.getByRole("button", { name: "Take over" }).click();
  await expect(dlg.getByRole("alert")).toContainText("A reason is required");
  await dlg.getByLabel("Reason").fill("Overdue, the first reviewer is away");
  await dlg.getByRole("button", { name: "Take over" }).click();
  await expect(p2.getByRole("heading", { name: "You took over this review from E2E ops" })).toBeVisible();
  await expect(p2.locator(".dbar").getByRole("button", { name: "Approve and go live" })).toBeVisible();
  const audit = await service().db.from("audit_log").select("reason").eq("action", "review_taken_over").eq("target_id", s.id);
  expect(audit.data?.[0]?.reason).toBe("Overdue, the first reviewer is away");
  await approveFlow(page); // ops 1 still has the old page: the database refuses
  await expect(page.locator("main [role=alert]").first()).toContainText("Another reviewer has this salon open");
  expect((await service().db.from("salons").select("status").eq("id", s.id).single()).data?.status).toBe("pending");
});

test("A-024 / PR-28: a note for the other reviewer is stored with its author; Mine lists what I hold", async ({ page, context, browser }) => {
  const s = await salon({ name: `N${uniq()}`, hoursAgo: 3995 }); // among the oldest, so it is on the first page of /queue
  await as(context, "ops");
  await page.goto(`/salons/${s.id}`); // opening takes the lock
  const note = page.getByRole("region", { name: "Note for the other reviewer" });
  await note.getByRole("textbox").fill("Proof is a Gumasta; owner asked to call after 6 PM");
  await note.getByRole("button", { name: "Save note" }).click();
  await expect(note.getByRole("status")).toHaveText("Note saved.");
  await page.goto("/queue");
  await page.getByRole("button", { name: /^Mine \(\d+\)$/ }).click();
  await expect(page.getByRole("link", { name: s.name })).toBeVisible();
  const ctx2 = await browser.newContext();
  const b = await signInAs(ctx2, { role: "super_admin", aal: "aal2" });
  cleanups.push(async () => { await b.cleanup(); await ctx2.close(); });
  const p2 = await ctx2.newPage();
  await p2.goto(`/salons/${s.id}`);
  const note2 = p2.getByRole("region", { name: "Note for the other reviewer" });
  await expect(note2.getByText(/^Note from E2E ops,/)).toBeVisible();
  await expect(note2.getByRole("textbox")).toHaveValue("Proof is a Gumasta; owner asked to call after 6 PM");
  await p2.goto("/queue");
  await p2.getByRole("button", { name: /^Mine \(\d+\)$/ }).click();
  await expect(p2.getByRole("link", { name: s.name })).toHaveCount(0); // ops holds it, not me
});

test("A-018: a saved view is private, shows in the sidebar and opens its filters; it can be deleted", async ({ page, context }) => {
  const name = `Overdue ${uniq()}`;
  await salon({ name: `V${uniq()}`, hoursAgo: 3995 }); // a waiting salon, so the list (not the empty state) shows
  await as(context, "ops");
  await page.goto("/queue");
  await page.getByRole("button", { name: /^Overdue \(\d+\)$/ }).click();
  await page.getByRole("button", { name: "Save view" }).click();
  const dlg = page.getByRole("dialog", { name: "Save this view" });
  await dlg.getByLabel("Name").fill(name);
  await dlg.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dlg.getByRole("status")).toContainText(`Saved “${name}”.`);
  await dlg.getByRole("button", { name: "Cancel" }).first().click();
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
  await expect(page).toHaveURL(/\/queue\?tab=overdue$/);
  await expect(page.getByRole("button", { name: /^Overdue \(\d+\)$/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Save view" }).click();
  await page.getByRole("dialog", { name: "Save this view" }).getByRole("button", { name: `Delete view ${name}` }).click();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name })).toHaveCount(0);
});

test("WCAG 2.1.4: single-key shortcuts can be switched off in Preferences", async ({ page, context }) => {
  const tag = uniq();
  await salon({ name: `P${tag} old`, hoursAgo: 4000 });
  await salon({ name: `P${tag} young`, hoursAgo: 3990 });
  await as(context, "ops");
  await page.goto("/preferences");
  await expect(page.getByRole("heading", { level: 1, name: "Keyboard shortcuts" })).toBeVisible();
  await expectNoSeriousA11y(page);
  const sw = page.getByRole("switch", { name: "Single-key shortcuts" });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "false");
  await page.goto("/queue");
  await expect(page.getByText("Single-key shortcuts are off.")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search salon or owner" }).fill(`P${tag}`);
  await page.getByRole("link", { name: `P${tag} old` }).focus();
  await page.keyboard.press("j");
  await expect(page.getByRole("link", { name: `P${tag} old` })).toBeFocused();
});

test("A-018: tabs, search and J/K with Enter (only while the table has focus); axe clean", async ({ page, context }) => {
  const tag = uniq();
  await salon({ name: `K${tag} old`, hoursAgo: 4000 });
  const young = await salon({ name: `K${tag} young`, hoursAgo: 3990 });
  await as(context, "ops");
  await page.goto("/queue");
  await expect(page.getByRole("heading", { level: 1, name: "Salon approvals" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^All \(\d+\)$/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("j"); // focus is not in the table: nothing moves
  await expect(page).toHaveURL(/\/queue$/);
  await page.getByRole("searchbox", { name: "Search salon or owner" }).fill(`K${tag}`);
  await expect(page.locator("tbody tr")).toHaveCount(2);
  await page.getByRole("link", { name: `K${tag} old` }).focus();
  await page.keyboard.press("j");
  await expect(page.getByRole("link", { name: `K${tag} young` })).toBeFocused();
  await expectNoSeriousA11y(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`/salons/${young.id}$`));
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
