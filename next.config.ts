import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const dev = process.env.NODE_ENV !== "production";

// shortcut: scripts allow 'unsafe-inline' (Next's inline bootstrap); move to per-request nonces if the admin ever renders untrusted HTML.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase}`, // data: TOTP QR code; blob: proof files; supabase: public shop-front photo
  "object-src 'self' blob:", // PDF proofs are shown from a local blob
  `connect-src 'self' ${supabase}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const config: NextConfig = {
  images: { unoptimized: true }, // no image optimisation service
  transpilePackages: ["@vaaro/i18n", "@vaaro/api"],
  poweredByHeader: false,
  // Security headers (security §1.5, §2.6) on every page and route; static assets keep their own caching.
  async headers() {
    return [
      {
        source: "/((?!_next/static|_next/image).*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Cache-Control", value: "no-store" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
};
export default config;
