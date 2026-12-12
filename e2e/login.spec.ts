import { expect, test } from "@playwright/test";

test("BR-06: login page loads in Gujarati", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "gu");
  await expect(page.getByRole("heading", { name: "એડમિન સાઇન ઇન" })).toBeVisible();
});

test("salons page loads", async ({ page }) => {
  await page.goto("/salons");
  await expect(page.getByRole("heading", { name: "સલૂન" })).toBeVisible();
});
