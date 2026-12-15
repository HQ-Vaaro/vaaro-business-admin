// Needs the local Supabase stack (pnpm db:start; E2E_STACK=1). Visual-quality guards: fonts that are really loaded, no page-level sideways scroll (A11Y-03).
import { expect, test } from "@playwright/test";
import { signInAs } from "./support/harness";

test.skip(!process.env.E2E_STACK, "needs the local Supabase stack: set E2E_STACK=1 after pnpm db:start");

const ROUTES = ["/", "/reports", "/queue", "/ratings", "/privacy", "/salons", "/customers", "/bookings", "/catalogue", "/cities", "/settings", "/templates", "/flags", "/revenue", "/admins", "/audit", "/questions"];
const LOADED = ["400", "500", "600"]; // the weights app/layout.tsx loads; any other weight is faux-bolded by the browser and looks smudged

let cleanup: () => Promise<unknown>;
test.afterAll(async () => { await cleanup?.(); });

test("A11Y-03: every screen renders only loaded font weights and never scrolls the page sideways", async ({ browser }) => {
  test.setTimeout(240_000);
  const ctx = await browser.newContext();
  const s = await signInAs(ctx, { role: "super_admin", aal: "aal2" });
  cleanup = s.cleanup;
  const page = await ctx.newPage();
  for (const width of [360, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => {
        const weights = new Set<string>();
        document.querySelectorAll("body *").forEach((el) => {
          if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) weights.add(getComputedStyle(el).fontWeight);
        });
        return { weights: [...weights], over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      expect(r.weights.filter((w) => !LOADED.includes(w)), `${route} @${width}: font weights not loaded`).toEqual([]);
      expect(r.over, `${route} @${width}: page scrolls sideways by ${r.over}px`).toBeLessThanOrEqual(0);
    }
  }
  await ctx.close();
});

test("fonts: Poppins is served from our own origin, no CDN", async ({ page }) => {
  const hosts = new Set<string>();
  page.on("response", (res) => { if (/\.(woff2?|ttf)(\?|$)/.test(res.url())) hosts.add(new URL(res.url()).origin); });
  await page.goto("/login", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  expect([...hosts]).toEqual(["http://localhost:3200"]);
  // faces load on first use, so only assert that the ones the login page uses are there
  expect(await page.evaluate(() => [...document.fonts].some((f) => f.family.includes("Poppins") && f.status === "loaded"))).toBe(true);
});

test("design Sidebar: who is signed in and Sign out stay in view at 1366x768 without scrolling the menu", async ({ browser }) => {
  test.setTimeout(120_000);
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const s = await signInAs(ctx, { role: "super_admin", aal: "aal2" });
  try {
    const page = await ctx.newPage();
    await page.goto("/", { waitUntil: "networkidle" });
    const box = await page.getByRole("button", { name: "Sign out" }).boundingBox();
    expect(box && box.y + box.height).toBeLessThanOrEqual(768);
    // the menu itself still scrolls to its last item
    await page.getByRole("link", { name: "Open questions" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("link", { name: "Open questions" })).toBeInViewport();
  } finally { await s.cleanup(); await ctx.close(); }
});
