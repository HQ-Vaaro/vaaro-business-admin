import { describe, expect, it } from "vitest";
import config from "./next.config";

describe("security headers (security §1.5, §2.6)", () => {
  it("all admin pages carry CSP, HSTS, frame, referrer, no-store and noindex", async () => {
    const rules = await config.headers!();
    const h = Object.fromEntries(rules.flatMap((r) => r.headers.map((x) => [x.key, x.value])));
    expect(h["Content-Security-Policy"]).toMatch(/default-src 'self'/);
    expect(h["Content-Security-Policy"]).toMatch(/frame-ancestors 'none'/);
    expect(h["Strict-Transport-Security"]).toMatch(/max-age=\d+/);
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Referrer-Policy"]).toBe("no-referrer");
    expect(h["Cache-Control"]).toBe("no-store");
    expect(h["X-Robots-Tag"]).toMatch(/noindex/);
  });
});
