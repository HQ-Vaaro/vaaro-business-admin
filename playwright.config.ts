import { defineConfig } from "@playwright/test";

const url = "http://localhost:3200";
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: url, browserName: "chromium" },
  webServer: { command: "pnpm dev", url, reuseExistingServer: !process.env.CI },
});
