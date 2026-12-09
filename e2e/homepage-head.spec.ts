// The launch-blocking brand gaps (social preview + brand favicon) and rendering finding R1
// (the sub-700px menu toggle) on the public homepage.
import { expect, test } from "@playwright/test";

const CARD = "https://www.precertly.site/brand/precertly-social-card.png";

test("the homepage declares the social preview and a brand favicon", async ({ page }) => {
  await page.goto("/");
  const selectors = [
    `meta[property="og:image"][content="${CARD}"]`,
    `meta[name="twitter:image"][content="${CARD}"]`,
    'link[rel="icon"][href="/brand/precertly-favicon.svg"]',
    'link[rel="apple-touch-icon"][href="/brand/precertly-apple-touch-icon.png"]',
  ];
  for (const selector of selectors) {
    await expect(page.locator(selector)).toHaveCount(1);
  }
});

test("the mobile header exposes every nav link through a labelled toggle", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 823 });
  await page.goto("/");

  const toggle = page.getByRole("button", { name: "Menu" });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAttribute("aria-controls", "navmenu");

  const nav = page.locator("#navmenu");
  await expect(nav).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(nav).toBeVisible();
  for (const name of ["How it works", "Why now", "Savings", "Pricing", "Research", "Sign in"]) {
    await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  }

  await page.keyboard.press("Escape");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(nav).toBeHidden();
});
