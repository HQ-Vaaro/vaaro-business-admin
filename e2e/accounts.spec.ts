// TE-19: email + password + authenticator code, forced first-login password change, and the Admins screen.
// Needs the local Supabase stack AND the Edge Functions admin-create-user / admin-reset-password served by the local edge runtime
// (pnpm db:start; supabase functions serve; E2E_STACK=1). Local only.
import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { expectNoSeriousA11y } from "../src/a11y";
import { localEnv, purgeUser, signInAs, totp } from "./support/harness";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const cleanups: (() => Promise<unknown>)[] = [];
test.afterEach(async () => { await Promise.all(cleanups.splice(0).map((c) => c())); });
const as = async (context: Parameters<typeof signInAs>[0], seed: Parameters<typeof signInAs>[1]) => {
  const s = await signInAs(context, seed);
  cleanups.push(s.cleanup);
  return s;
};
const svc = () => { const l = localEnv(); return createClient(l.url, l.service, { auth: { persistSession: false } }); };
/** Removes an account the UI created (found by email) and its pending invite. */
const cleanupEmail = (email: string) => cleanups.push(async () => {
  const db = svc();
  const { data } = await db.auth.admin.listUsers({ perPage: 1000 });
  const u = data?.users.find((x) => x.email === email);
  if (u) await purgeUser(db, u.id);
  await db.from("admin_invites").delete().eq("email", email);
});
const newPassword = () => `Aa1-${randomUUID()}`; // 12+ characters, letters and digits; test only

async function signInThroughUi(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Work email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}

test("TE-19: a Super Admin creates an ops user; the temporary password shows once; the new user changes it, enrols TOTP and sees only ops pages", async ({ page, context, browser }) => {
  await as(context, { role: "super_admin", aal: "aal2" });
  const email = `e2e-${randomUUID()}@example.test`;
  cleanupEmail(email);

  await page.goto("/admins");
  await expect(page.getByRole("heading", { name: "Team", level: 1 })).toBeVisible();
  await expectNoSeriousA11y(page);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Role", { exact: true }).selectOption("ops");
  await page.getByRole("button", { name: "Create account" }).click();
  const reason = page.getByRole("dialog");
  await reason.getByLabel(/reason/i).fill("New operations hire, e2e");
  await reason.getByRole("button", { name: "Create account" }).click();

  const secretBox = page.getByRole("dialog", { name: `Account created for ${email}` });
  await expect(secretBox).toBeVisible();
  await expect(secretBox).toContainText("Share this only in person or by phone call, never in chat or email; it must be changed at first login.");
  await expect(secretBox.getByRole("button", { name: "Copy password" })).toBeVisible();
  const temp = (await secretBox.getByTestId("temp-password").textContent())!.trim();
  expect(temp.length).toBeGreaterThanOrEqual(12);
  await expectNoSeriousA11y(page);

  // gone after closing and after a reload; the list shows the account as active
  await secretBox.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(page.getByText(temp)).toHaveCount(0);
  await expect(page.getByRole("row", { name: new RegExp(email) })).toContainText("Operations");

  // the new user: password, authenticator enrolment, forced password change, ops pages only
  const ctx = await browser.newContext();
  try {
    const p = await ctx.newPage();
    await signInThroughUi(p, email, temp);
    await expect(p).toHaveURL(/\/mfa$/);
    await expect(p.getByRole("heading", { name: "Set up your authenticator app" })).toBeVisible();
    const secret = (await p.locator("code").textContent())!.trim();
    await p.getByLabel("Authenticator code").fill(totp(secret));
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(p).toHaveURL(/\/change-password$/);
    await p.goto("/salons"); // every admin page redirects until the password is changed
    await expect(p).toHaveURL(/\/change-password$/);
    const fresh = newPassword();
    await p.getByLabel("New password", { exact: true }).fill(fresh);
    await p.getByLabel("New password again").fill(fresh);
    await p.getByRole("button", { name: "Change password" }).click();
    await expect(p.getByRole("navigation", { name: "Main" })).toBeVisible();
    await expect(p).toHaveURL(/\/$/);
    const nav = p.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Salon approvals" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Team" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Audit log" })).toHaveCount(0);
    await p.goto("/admins");
    await expect(p).toHaveURL(/\/no-access$/);
  } finally {
    await ctx.close();
  }
});

test("TE-19: a temporary password must be replaced: short, letters-only and mismatched entries are refused, a good one opens the shell; the top bar changes it later", async ({ page, context }) => {
  const s = await as(context, { role: "ops", aal: "aal2", mustChange: true });
  await page.goto("/");
  await expect(page).toHaveURL(/\/change-password$/);
  await expect(page.getByText("You signed in with a temporary password")).toBeVisible();
  await expectNoSeriousA11y(page);
  const fill = async (a: string, b: string) => {
    await page.getByLabel("New password", { exact: true }).fill(a);
    await page.getByLabel("New password again").fill(b);
    await page.getByRole("button", { name: "Change password" }).click();
  };
  await fill("short1", "short1");
  await expect(page.locator("p[role=alert]")).toContainText("at least 12 characters");
  await fill("onlylettersonlyletters", "onlylettersonlyletters");
  await expect(page.locator("p[role=alert]")).toContainText("letters and digits");
  await fill("Abcdefgh1234x", "Abcdefgh1234y");
  await expect(page.locator("p[role=alert]")).toContainText("not the same");
  const fresh = newPassword();
  await fill(fresh, fresh);
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();

  const { url, anon } = localEnv();
  const check = await createClient(url, anon, { auth: { persistSession: false } }).auth.signInWithPassword({ email: s.email, password: fresh });
  expect(check.error).toBeNull(); // the password really changed

  await page.getByRole("link", { name: "Preferences" }).click(); // voluntary change from Preferences (sidebar)
  await page.getByRole("link", { name: "Change password" }).click();
  await expect(page).toHaveURL(/\/change-password$/);
  await expect(page.getByText("You signed in with a temporary password")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Back to home" })).toBeVisible();
});

test("TE-19: sign in with email and password, then the authenticator code opens the shell", async ({ page, context }) => {
  const { email, password, secret } = await as(context, { role: "support", aal: "aal1", enrolled: true });
  await context.clearCookies();
  await signInThroughUi(page, email, password);
  await expect(page).toHaveURL(/\/mfa$/);
  await page.getByLabel("Authenticator code").fill(totp(secret));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  // TE-19 hosting check: the session cookies are Secure and SameSite=Lax (localhost counts as a secure origin)
  const session = (await context.cookies()).filter((c) => /^sb-.+-auth-token/.test(c.name));
  expect(session.length).toBeGreaterThan(0);
  for (const c of session) expect({ name: c.name, secure: c.secure, sameSite: c.sameSite }).toEqual({ name: c.name, secure: true, sameSite: "Lax" });
});

test("TE-19: a wrong password and an unknown email give the same generic message", async ({ page, context }) => {
  const { email } = await as(context, { role: "ops", aal: "aal1", enrolled: true });
  await context.clearCookies();
  await signInThroughUi(page, email, newPassword());
  // A-002: one message for both, never which field was wrong
  const wrong = "Email or password is not right";
  await expect(page.locator("main [role=alert]")).toContainText(wrong);
  await expect(page.getByLabel("Work email")).toHaveAttribute("aria-invalid", "true");
  await signInThroughUi(page, `nobody-${randomUUID()}@example.test`, newPassword());
  await expect(page.locator("main [role=alert]")).toContainText(wrong);
  await expect(page).toHaveURL(/\/login$/);
  await expectNoSeriousA11y(page);
});

test("TE-19: there is no sign-up path: no pages or OAuth callback to reach, and Auth refuses a public email sign-up", async ({ page }) => {
  for (const path of ["/signup", "/register", "/sign-up", "/auth/callback", "/forgot-password", "/reset-password"]) {
    await page.goto(path); // signed out: the proxy sends every unknown path to the sign-in screen, which has no sign-up
    await expect(page, path).toHaveURL(/\/login$/);
    await expect(page.getByRole("link")).toHaveCount(0);
  }
  const { url, anon } = localEnv();
  const r = await createClient(url, anon, { auth: { persistSession: false } }).auth.signUp({ email: `e2e-${randomUUID()}@example.test`, password: newPassword() });
  expect(r.error).not.toBeNull();
  expect(r.data.user).toBeNull();
});

test("TE-19: a role that is not super admin cannot see or call user management", async ({ page, context }) => {
  const s = await as(context, { role: "ops", aal: "aal2" });
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Team" })).toHaveCount(0);
  await page.goto("/admins");
  await expect(page).toHaveURL(/\/no-access$/);

  // the database and the Edge Functions refuse too, whatever the screen shows
  const { url, anon } = localEnv();
  const sb = createClient(url, anon, { auth: { persistSession: false } });
  const login = await sb.auth.signInWithPassword({ email: s.email, password: s.password });
  expect(login.error).toBeNull();
  const factor = (await sb.auth.mfa.listFactors()).data?.totp[0];
  const ch = await sb.auth.mfa.challenge({ factorId: factor!.id });
  const ver = await sb.auth.mfa.verify({ factorId: factor!.id, challengeId: ch.data!.id, code: totp(s.secret) });
  expect(ver.error).toBeNull();
  const token = (await sb.auth.getSession()).data.session!.access_token;
  expect((await sb.rpc("admin_list_admins")).error).not.toBeNull();
  const email = `e2e-${randomUUID()}@example.test`;
  cleanupEmail(email);
  const fn = await fetch(`${url}/functions/v1/admin-create-user`, {
    method: "POST", headers: { authorization: `Bearer ${token}`, apikey: anon, "content-type": "application/json" },
    body: JSON.stringify({ email, role: "ops", reason: "should be refused" }),
  });
  expect(fn.status).toBe(403);
  expect(await fn.text()).not.toContain("temporary_password");
});

test("TE-19: a deactivated account is refused on its next request and can be reactivated by a Super Admin", async ({ page, context, browser }) => {
  await as(context, { role: "super_admin", aal: "aal2" });
  const vctx = await browser.newContext();
  const vsession = await signInAs(vctx, { role: "ops", aal: "aal2" });
  cleanups.push(vsession.cleanup);
  const vp = await vctx.newPage();
  await vp.goto("/");
  await expect(vp.getByRole("navigation", { name: "Main" })).toBeVisible();

  await page.goto("/admins");
  const row = page.getByRole("row", { name: new RegExp(vsession.email) });
  await row.getByRole("button", { name: "Deactivate" }).click();
  await page.getByRole("dialog").getByLabel(/reason/i).fill("Left the team, e2e");
  await page.getByRole("dialog").getByRole("button", { name: "Deactivate" }).click();
  await expect(page.getByRole("row", { name: new RegExp(vsession.email) })).toContainText("Disabled");

  await vp.goto("/"); // the next request
  await expect(vp.getByRole("navigation", { name: "Main" })).toHaveCount(0);
  await expect(vp).toHaveURL(/\/(login|no-access)(\?|$)/);
  await vctx.close();

  await page.getByRole("row", { name: new RegExp(vsession.email) }).getByRole("button", { name: "Reactivate" }).click();
  await page.getByRole("dialog").getByLabel(/reason/i).fill("Back again, e2e");
  await page.getByRole("dialog").getByRole("button", { name: "Reactivate" }).click();
  await expect(page.getByRole("row", { name: new RegExp(vsession.email) })).toContainText("Active");
});

test("TE-19: a Super Admin changes a role and resets a password; the new temporary password shows once", async ({ page, context, browser }) => {
  const me = await as(context, { role: "super_admin", aal: "aal2" });
  const target = await as(await browser.newContext(), { role: "finance", aal: "aal1" });
  await page.goto("/admins");
  const row = () => page.getByRole("row", { name: new RegExp(target.email) });
  await row().getByLabel(`Role for ${target.email}`).selectOption("support");
  await row().getByRole("button", { name: "Change role" }).click();
  await page.getByRole("dialog").getByLabel(/reason/i).fill("Moved to support, e2e");
  await page.getByRole("dialog").getByRole("button", { name: "Change role" }).click();
  await expect(row()).toContainText("Support");

  await row().getByRole("button", { name: "Reset password" }).click();
  await page.getByRole("dialog").getByLabel(/reason/i).fill("Forgot it, e2e");
  await page.getByRole("dialog").getByRole("button", { name: "Reset password" }).click();
  const box = page.getByRole("dialog", { name: `New temporary password for ${target.email}` });
  await expect(box).toBeVisible();
  const temp = (await box.getByTestId("temp-password").textContent())!.trim();
  await box.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(page.getByText(temp)).toHaveCount(0);
  // you cannot act on yourself: no controls on your own row
  await expect(page.getByRole("row", { name: new RegExp(me.email) }).getByRole("button")).toHaveCount(0);
});
