import { defineConfig } from "@playwright/test";

const url = "http://localhost:3200";
const env = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.E2E_SUPABASE_ANON_KEY ?? "anon-test-key",
  NEXT_PUBLIC_ADMIN_EMAIL_DOMAIN: "example.test", // test value, not the real domain
};
// Production build and server: the headers and sizes under test are the real ones. Desktop first, 1366x768 (A11Y-03).
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  globalSetup: "./e2e/support/global-setup.ts",
  use: { baseURL: url, browserName: "chromium", viewport: { width: 1366, height: 768 } },
  webServer: { command: "pnpm build && pnpm start", url, timeout: 240_000, reuseExistingServer: !process.env.CI, env },
});
