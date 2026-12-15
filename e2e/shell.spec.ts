// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). The harness refuses any non-local project.
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11y } from "../src/a11y";
import { signInAs, totp } from "./support/harness";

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
    await expect(page.getByRole("heading", { name: "Enter your code" })).toBeVisible();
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
    await page.getByLabel("6-digit code").fill("000000");
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page.locator("p[role=alert]")).toContainText("did not match");
    await expect(page).toHaveURL(/\/mfa$/);
    await page.getByLabel("6-digit code").fill(totp(s.secret));
    await page.getByRole("button", { name: "Verify" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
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
  await expect(page.getByText("Operations")).toBeVisible();
});

test("finance sees none of Slice 1's pages and gets no-access for a typed URL", async ({ page, context }) => {
  await as(context, { role: "finance", aal: "aal2" });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveCount(9); // Dashboard, Reports, Services catalogue, Cities, Rules and messages, Templates, Flags, Fees and revenue (FE-01 preview), Open questions
  await page.goto("/salons");
  await expect(page).toHaveURL(/\/no-access$/);
});

test("shell: top bar, sign out, and axe clean at 1366x768", async ({ page, context }) => {
  await as(context, { role: "super_admin", aal: "aal2" });
  await page.goto("/");
  await expect(page.getByText(/Second factor valid for \d+ minutes?/)).toBeVisible();
  await expectNoSeriousA11y(page);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/salons");
  await expect(page).toHaveURL(/\/login/);
});
