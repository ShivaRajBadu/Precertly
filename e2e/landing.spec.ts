// Checks that visitors can find Precertly's official social profiles from the public homepage.
import { expect, test } from "@playwright/test";

test("the homepage footer links to Precertly's social profiles", async ({ page }) => {
  await page.goto("/");

  const footer = page.getByRole("contentinfo");
  const profiles = [
    { name: "Instagram", url: "https://www.instagram.com/precertly2026/" },
    { name: "X", url: "https://x.com/precertly" },
    { name: "Reddit", url: "https://www.reddit.com/user/precertly/" },
  ];

  for (const { name, url } of profiles) {
    const link = footer.getByRole("link", { name, exact: true });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", url);
  }
});
