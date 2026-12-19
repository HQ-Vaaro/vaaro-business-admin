// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). The harness refuses any non-local project.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs, totp } from "./support/harness";
import { service } from "./support/salons";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], seed: Parameters<typeof signInAs>[1]) => {
  const s = await signInAs(context, seed);
  cleanups.push(s.cleanup);
  return s;
};

test.describe("AUTH-09: password user + TOTP", () => {
  test("aal1 is held at the TOTP step: no admin route opens, the RPC refuses", async ({ page, context }) => {
    const s = await as(context, { role: "ops", aal: "aal1", enrolled: true });
    for (const path of ["/", "/salons"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/mfa$/);
    }
    await expect(page.getByRole("heading", { name: "Enter your authenticator code" })).toBeVisible();
    // the database refuses too: an aal1 token calls admin_me and gets 42501
    const token = JSON.parse(Buffer.from((await context.cookies()).map((c) => c.value).join("").replace(/^base64-/, ""), "base64url").toString()).access_token as string;
    const r = await page.request.post(`${process.env.E2E_SUPABASE_URL ?? "http://127.0.0.1:54321"}/rest/v1/rpc/admin_me`, {
      headers: { apikey: process.env.E2E_SUPABASE_ANON_KEY ?? "", Authorization: `Bearer ${token}` },
      data: {},
    });
    expect(r.status()).toBeGreaterThanOrEqual(400);
    expect(s.secret).not.toBe("");
  });

  test("a wrong code stays on the step, the right code opens the shell", async ({ page, context }) => {
    const s = await as(context, { role: "ops", aal: "aal1", enrolled: true });
    await page.goto("/");
    // A-004: wrong code keeps the step, red field, one message
    await page.getByLabel("Authenticator code").fill("000 000");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.locator("main [role=alert]")).toHaveText("That code is not right. Wait for the next code and try again.");
    await expect(page.getByLabel("Authenticator code")).toHaveAttribute("aria-invalid", "true");
    await expectNoSeriousA11y(page);
    await expect(page).toHaveURL(/\/mfa$/);
    // a code made in the last seconds of its 30 s window can expire before the server checks it
    if (Date.now() % 30_000 > 25_000) await page.waitForTimeout(30_000 - (Date.now() % 30_000) + 200);
    await page.getByLabel("Authenticator code").fill(totp(s.secret));
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  });

  test("A-008 / PR-30: admin_mfa_max_tries wrong codes lock the account; the lock shows its end time and survives a reload", async ({ page, context }) => {
    await as(context, { role: "ops", aal: "aal1", enrolled: true });
    const { data } = await service().db.from("settings").select("value").eq("key", "admin_mfa_max_tries").single();
    const tries = Number(data!.value); // rule: PR-30, read from settings, not assumed
    await page.goto("/mfa");
    for (let i = 0; i < tries; i++) {
      await page.getByLabel("Authenticator code").fill(i % 2 ? "000000" : "111111");
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      if (i < tries - 1) await expect(page.locator("main [role=alert]")).toHaveText(/not right/);
    }
    await expect(page.getByRole("heading", { name: "This account is locked", level: 1 })).toBeVisible();
    await expect(page.getByText(/The lock lifts by itself at \d{1,2}:\d{2} [AP]M IST/)).toBeVisible();
    await expect(page.getByText("Ask the other Super Admin to reset your authenticator.")).toBeVisible();
    await expectNoSeriousA11y(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "This account is locked", level: 1 })).toBeVisible(); // admin_mfa_lock_status at aal1
    await page.getByRole("button", { name: "Back to sign in" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("A-003: Sign in stays off until all 6 digits are typed; a pasted code with a space works", async ({ page, context }) => {
    await as(context, { role: "ops", aal: "aal1", enrolled: true });
    await page.goto("/mfa");
    const code = page.getByLabel("Authenticator code");
    await expect(code).toHaveAttribute("autocomplete", "one-time-code");
    await code.fill("482");
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeDisabled();
    await code.fill("482 913");
    await expect(code).toHaveValue("482 913");
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
  });

  test("first sign-in enrols: QR code shown, axe clean", async ({ page, context }) => {
    await as(context, { role: "ops", aal: "aal1", enrolled: false });
    await page.goto("/mfa");
    await expect(page.getByRole("heading", { name: "Set up your authenticator app" })).toBeVisible();
    await expect(page.getByRole("img", { name: /QR code/ })).toBeVisible();
    await expectNoSeriousA11y(page);
  });
});

test("AUTH-10: a phone-provider user with aal2 and no role gets the no-access page", async ({ page, context }) => {
  await as(context, { role: null, provider: "phone", aal: "aal2" });
  await page.goto("/");
  await expect(page).toHaveURL(/\/no-access$/);
  await expect(page.getByRole("heading", { name: "No access" })).toBeVisible();
});

test("AUTH-10: an email aal2 user with no role also gets no access", async ({ page, context }) => {
  await as(context, { role: null, aal: "aal2" });
  await page.goto("/");
  await expect(page).toHaveURL(/\/no-access$/);
});

test("nav shows only what the role may use; ops sees no Audit log", async ({ page, context }) => {
  await as(context, { role: "ops", aal: "aal2" });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "Salon approvals" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Salons" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Audit log" })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Customers" })).toHaveCount(0);
  await expect(page.locator(".bar .tchip", { hasText: /^Ops$/ })).toBeVisible(); // TE-19 role chip, design wording
});

test("finance sees none of Slice 1's pages and gets no-access for a typed URL", async ({ page, context }) => {
  await as(context, { role: "finance", aal: "aal2" });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(9); // Dashboard, Reports, Shadow ledger (FE-01 preview), Catalogue, Settings, Cities, Templates, Flags, Open questions
  await page.goto("/salons");
  await expect(page).toHaveURL(/\/no-access$/);
});

test("shell: top bar, sign out, and axe clean at 1366x768", async ({ page, context }) => {
  await as(context, { role: "super_admin", aal: "aal2" });
  await page.goto("/");
  await expect(page.locator(".bar .tchip").filter({ hasText: /Step-up valid until \d{1,2}:\d{2} [AP]M/ })).toBeVisible(); // rule: PR-20
  await expectNoSeriousA11y(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/salons");
  await expect(page).toHaveURL(/\/login/);
});

// TE-21: the approved Admin v2 shell (admin/HANDOFF.md §2, lib-admin-shell.js). Values measured, not eyeballed.
test.describe("TE-21 design shell", () => {
  test("1440: sidebar 232, top bar 52 with the dashed tear line, title with its ink tab, design tokens", async ({ page, context }) => {
    await as(context, { role: "super_admin", aal: "aal2" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/bookings");
    const m = await page.evaluate(() => {
      const cs = (q: string, pseudo?: string) => getComputedStyle(document.querySelector(q)!, pseudo);
      return {
        side: document.querySelector(".side")!.getBoundingClientRect().width, bar: document.querySelector(".bar")!.getBoundingClientRect().height,
        tear: cs(".bar").borderBottomStyle, body: cs("body").backgroundColor, h1: cs("main h1").fontSize, h1w: cs("main h1").fontWeight,
        tab: cs("main h1", "::before").width, active: cs(".nv.on").boxShadow, groups: [...document.querySelectorAll(".nav-h")].map((g) => g.textContent),
      };
    });
    expect(m.side).toBe(232);
    expect(m.bar).toBe(52);
    expect(m.tear).toBe("dashed");
    expect(m.body).toBe("rgb(246, 245, 242)"); // cream #F6F5F2
    expect([m.h1, m.h1w, m.tab]).toEqual(["20px", "600", "6px"]);
    expect(m.active).toContain("inset");
    expect(m.groups).toEqual(["Overview", "Review and trust", "Marketplace", "Platform"]);
    await expect(page.getByRole("link", { name: "Bookings" })).toHaveAttribute("aria-current", "page");
    await expect(page.locator(".bar-crumb")).toHaveText("Marketplace");
  });

  test("1024: the sidebar is an 88 px rail and every item keeps a visible label", async ({ page, context }) => {
    await as(context, { role: "super_admin", aal: "aal2" });
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto("/");
    expect((await page.locator(".side").boundingBox())!.width).toBe(88);
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Salon approvals" }).locator(".nv-t")).toBeVisible();
    await expectNoSeriousA11y(page);
  });

  test("Ctrl K opens the page menu (navigation only); Esc closes it", async ({ page, context }) => {
    await as(context, { role: "super_admin", aal: "aal2" });
    await page.goto("/", { waitUntil: "networkidle" }); // the shortcut listener exists once the page is interactive
    const dlg = page.getByRole("dialog", { name: "Go to a page" });
    await expect(async () => { await page.keyboard.press("Control+k"); await expect(dlg).toBeVisible({ timeout: 500 }); }).toPass();
    await page.keyboard.type("audit");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/audit$/);
    await page.keyboard.press("Control+k");
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
  });

  test("A-095: offline shows the banner and pauses actions; back online resumes", async ({ page, context }) => {
    await as(context, { role: "super_admin", aal: "aal2" });
    await page.goto("/settings");
    await context.setOffline(true);
    await expect(page.locator(".offline")).toContainText("Actions are paused until you reconnect.");
    await expect(page.locator("fieldset.gate")).toHaveAttribute("disabled", "");
    await expect(page.locator("fieldset.gate").locator("input, button").first()).toBeDisabled(); // controls inside a disabled fieldset
    await context.setOffline(false);
    await expect(page.getByText("You are offline.")).toBeHidden();
    await expect(page.locator("fieldset.gate")).not.toHaveAttribute("disabled");
  });
});
