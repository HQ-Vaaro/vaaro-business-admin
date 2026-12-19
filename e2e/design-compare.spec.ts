// Side-by-side images for pull requests: approved design (left) and the built screen (right), 1440 and 1024 px (TE-21).
// Not a pass/fail check (seeded data differs from the design's sample data); the measurable parts are asserted in shell.spec.ts and login.spec.ts.
// Run: DESIGN_COMPARE=1 DESIGN_SHOTS=<folder of design PNGs named A-001-Main.png …> E2E_STACK=1 pnpm exec playwright test e2e/design-compare.spec.ts
import { readFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { signInAs } from "./support/harness";

test.skip(!process.env.DESIGN_COMPARE || !process.env.E2E_STACK, "only on request: DESIGN_COMPARE=1 with the local stack");

const shots = process.env.DESIGN_SHOTS ?? "";
const out = "docs/design-compare/v2";
const design = (id: string) => readdirSync(shots).find((f) => f.startsWith(`${id}-`) && f.endsWith(".png"))!;

async function pair(page: Page, id: string, name: string) {
  mkdirSync(out, { recursive: true });
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    const built = (await page.screenshot({ fullPage: false })).toString("base64");
    const left = width === 1440 ? readFileSync(join(shots, design(id))).toString("base64") : null;
    const view = await page.context().newPage();
    await view.setViewportSize({ width: 2 * 1440 + 48, height: 980 });
    await view.setContent(`<body style="margin:0;padding:16px;background:#ddd;font:600 16px sans-serif;display:flex;gap:16px;align-items:flex-start">
      <figure style="margin:0;width:1440px"><figcaption>${id} design (approved)</figcaption>${left ? `<img style="width:1440px" src="data:image/png;base64,${left}">` : "<p>Design is drawn at 1440 px; 1024 follows its rail rules.</p>"}</figure>
      <figure style="margin:0;width:1440px"><figcaption>Built, ${width} px</figcaption><img style="width:${width}px" src="data:image/png;base64,${built}"></figure></body>`);
    await view.screenshot({ path: `${out}/${id}-${name}-${width}.png`, fullPage: true });
    await view.close();
  }
}

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); }); // seeded admins go even if a step fails (at most 2 super admins)

test("M1 shell and M2 sign-in", async ({ browser }) => {
  test.setTimeout(600_000);
  // signed out
  let ctx = await browser.newContext();
  let page = await ctx.newPage();
  await page.goto("/login");
  await pair(page, "A-001", "login");
  await page.getByLabel("Work email").fill("someone@example.test");
  await page.getByLabel("Password", { exact: true }).fill("wrong-password-1");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("main [role=alert]").waitFor();
  await pair(page, "A-002", "login-error");
  await page.goto("/login?expired=1&next=%2Fbookings");
  await pair(page, "A-009", "signed-out");
  await ctx.close();

  // password done, code step (aal1)
  ctx = await browser.newContext();
  let s = await signInAs(ctx, { role: "ops", aal: "aal1", enrolled: true });
  cleanups.push(s.cleanup);
  page = await ctx.newPage();
  await page.goto("/mfa");
  await page.getByLabel("Authenticator code").waitFor();
  await page.getByLabel("Authenticator code").fill("482");
  await pair(page, "A-003", "code");
  await page.getByLabel("Authenticator code").fill("000000");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.locator("main [role=alert]").waitFor();
  await pair(page, "A-004", "code-wrong");
  // A-008: Auth refuses more tries (429); simulated here, the real limit is Auth's
  await page.route("**/auth/v1/factors/*/verify", (r) => r.fulfill({ status: 429, contentType: "application/json", body: '{"code":"over_request_rate_limit","msg":"too many"}' }));
  await page.getByLabel("Authenticator code").fill("111111");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("heading", { name: "This account is locked" }).waitFor();
  await pair(page, "A-008", "locked");
  await ctx.close();

  // shell (A-049 is the Bookings list; the shell is what M1 changes)
  ctx = await browser.newContext();
  s = await signInAs(ctx, { role: "super_admin", aal: "aal2" });
  cleanups.push(s.cleanup);
  page = await ctx.newPage();
  await page.goto("/bookings", { waitUntil: "networkidle" });
  await pair(page, "A-049", "shell-bookings");
  await page.goto("/", { waitUntil: "networkidle" });
  await pair(page, "A-011", "shell-dashboard");
  await ctx.close();
});

test("M4 salon approvals", async ({ browser }) => {
  test.setTimeout(600_000);
  const { seedSalon, removeSalon } = await import("./support/salons");
  const salon = await seedSalon({ name: "Ravi Hair Art", hoursAgo: 24 * 400, type: "barber" }); // the oldest waiting, as drawn
  cleanups.push(() => removeSalon(salon));
  // another reviewer opens it first (A-024)
  const octx = await browser.newContext();
  const o = await signInAs(octx, { role: "ops", aal: "aal2" });
  cleanups.push(async () => { await o.cleanup(); await octx.close(); });
  await (await octx.newPage()).goto(`/salons/${salon.id}`);

  const ctx = await browser.newContext();
  const s = await signInAs(ctx, { role: "super_admin", aal: "aal2" });
  cleanups.push(s.cleanup);
  const page = await ctx.newPage();
  await page.goto("/queue", { waitUntil: "networkidle" });
  await pair(page, "A-018", "queue");
  await page.goto(`/salons/${salon.id}`, { waitUntil: "networkidle" });
  await pair(page, "A-024", "review-locked");
  await page.getByRole("button", { name: "Take over to decide" }).click();
  await page.getByLabel("Reason").fill("Overdue, the other reviewer is away");
  await page.getByRole("dialog").getByRole("button", { name: "Take over" }).click();
  await page.getByRole("heading", { name: /You took over this review/ }).waitFor();
  for (const c of ["Shop-front photo shows", "Proof is readable", "Area and type match", "Services and prices look"]) await page.getByRole("checkbox", { name: new RegExp(c) }).check();
  await pair(page, "A-026", "review-ready");
  await page.getByRole("button", { name: "Reject with reason" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: /unclear or dark/ }).check();
  await pair(page, "A-028", "reject");
  await page.keyboard.press("Escape");
  await page.locator(".dbar").getByRole("button", { name: "Approve and go live" }).click();
  await page.getByRole("dialog").waitFor();
  await pair(page, "A-029", "approve-confirm");
  await ctx.close();
});

test("M5 salons", async ({ browser }) => {
  test.setTimeout(600_000);
  const { seedSalon, removeSalon, service } = await import("./support/salons");
  const { totp } = await import("./support/harness");
  const salon = await seedSalon({ name: "Royal Cut Barber", status: "live", type: "barber" }); // as drawn on A-038..A-040
  cleanups.push(() => removeSalon(salon));
  const { db } = service();
  const svc = (await db.from("services").select("id").eq("salon_id", salon.id).single()).data!.id as string;
  const at = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();
  const rows = (await db.from("bookings").insert([
    { salon_id: salon.id, service_id: svc, customer_name: "Meera", customer_phone: "+919000077011", source: "phone", status: "accepted", slot_start: at(4), slot_end: at(4.5) },
    { salon_id: salon.id, service_id: svc, customer_name: "Hardik", customer_phone: "+919000077012", source: "marketplace", status: "requested", slot_start: at(26), slot_end: at(26.5) },
    { salon_id: salon.id, service_id: svc, customer_name: "Nirav", customer_phone: "+919000077013", source: "marketplace", status: "done", slot_start: at(-20), slot_end: at(-19.5) },
  ]).select("id")).data!;
  await db.from("ratings").insert({ booking_id: rows[2]!.id, salon_id: salon.id, stars: 4, comment: "Good haircut, fair price." });

  const ctx = await browser.newContext();
  const s = await signInAs(ctx, { role: "super_admin", aal: "aal2" });
  cleanups.push(s.cleanup);
  const page = await ctx.newPage();
  await page.goto("/salons", { waitUntil: "networkidle" });
  await pair(page, "A-033", "salons-list"); // the design draws the loading state; the built pair shows the loaded list with the same columns
  await page.goto(`/salons/${salon.id}`, { waitUntil: "networkidle" });
  await pair(page, "A-036", "salon-detail");
  await page.getByRole("button", { name: "Suspend salon" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.waitFor();
  await pair(page, "A-038", "suspend-empty");
  await dlg.getByRole("radio", { name: "Customers reported abuse" }).check();
  await dlg.getByLabel("Note for the audit log (required)").fill("Three customers reported abusive messages from the owner on 14 and 15 Dec. Case ref #A-0412.");
  await dlg.getByLabel("Authenticator code (needed to suspend)").fill(totp(s.secret));
  await pair(page, "A-039", "suspend-ready");
  await dlg.getByRole("button", { name: "Suspend salon" }).click();
  await page.getByRole("button", { name: "Reinstate salon" }).waitFor();
  await pair(page, "A-040", "suspended");
  await ctx.close();
});

test("Salon requests (PR-32)", async ({ browser }) => {
  test.setTimeout(600_000);
  const { randomUUID } = await import("node:crypto");
  const { service } = await import("./support/salons");
  const { db } = service();
  const ctx = await browser.newContext();
  const s = await signInAs(ctx, { role: "super_admin", aal: "aal2" });
  cleanups.push(s.cleanup);
  const page = await ctx.newPage();
  if ((await db.from("salon_asks").select("id", { count: "exact", head: true })).count === 0) { // A-129 only on a stack with no requests
    await page.goto("/salon-requests", { waitUntil: "networkidle" });
    await pair(page, "A-129", "requests-empty");
  }
  // the design's sample (A-128): two possible duplicates on Kalavad Road, the others in their own areas
  const area = (await db.from("areas").insert({ name: "Kalavad Road" }).select("id").single()).data!.id as string;
  cleanups.push(async () => { await db.from("salon_asks").delete().eq("area_id", area); await db.from("areas").delete().eq("id", area); });
  const seed = async (name: string, people: number, status = "new", daysAgo = people) => {
    const id = randomUUID();
    const key = name.replace(/&/g, " and ").toLowerCase().replace(/[\s\p{P}]+/gu, " ").trim();
    await db.from("salon_asks").insert({ id, slug: `${key.replace(/ /g, "-")}-kalavad-road`, name, name_key: key, area_id: area, status });
    await db.from("salon_ask_voices").insert(Array.from({ length: people }, (_, i) => ({ ask_id: id, voter_key: `d:${randomUUID()}`, created_at: new Date(Date.now() - (daysAgo - i) * 86_400_000).toISOString() })));
    return id;
  };
  const trims = await seed("Trims and Tales Unisex", 12, "new", 11);
  await seed("Trims and Tales", 3);
  await seed("Gents Cut Studio", 9, "contacted");
  await seed("Glow Lounge", 7, "onboarding");
  await page.goto("/salon-requests", { waitUntil: "networkidle" });
  await pair(page, "A-128", "requests-list");
  await page.goto(`/salon-requests/${trims}`, { waitUntil: "networkidle" });
  await pair(page, "A-130", "request-detail");
  await page.getByRole("button", { name: "Review the merge" }).click();
  await page.getByRole("dialog").waitFor();
  await pair(page, "A-132", "request-merge");
  await page.keyboard.press("Escape");
  const { seedSalon, removeSalon } = await import("./support/salons");
  const salon = await seedSalon({ name: "Hair Lounge" });
  cleanups.push(() => removeSalon(salon));
  const hair = await seed("Hair Lounge", 8, "new", 13);
  await db.from("salon_ask_notes").insert({ ask_id: hair, body: "Owner agreed, sent the profile on 16 Dec" });
  await db.from("salon_asks").update({ status: "joined", salon_id: salon.id, joined_at: new Date().toISOString() }).eq("id", hair);
  await page.goto(`/salon-requests/${hair}`, { waitUntil: "networkidle" });
  await pair(page, "A-131", "request-joined");
  await ctx.close();
});
