import { expect, test, type Page } from "@playwright/test";
import { createHmac } from "node:crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function totp(secret: string): string {
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const ch of secret.replace(/\s/g, "")) {
    value = (value << 5) | ALPHABET.indexOf(ch);
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  return String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0");
}

async function signUpWithMfa(page: Page, email: string): Promise<string> {
  await page.goto("/signup");
  await page.fill("#practice", "E2E Test Practice (delete me)");
  await page.fill("#name", "Dr. E2E Tester");
  await page.fill("#email", email);
  await page.fill("#password", "correct-horse-battery-9");
  await page.check('input[name="baa"]');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/\/security$/);
  await page.click("text=Set up two-factor sign-in");
  const key = (await page.locator("span.font-mono").first().textContent())!.trim();
  await page.fill("#code", totp(key));
  await page.click('button:has-text("Turn on")');
  await expect(page).toHaveURL(/\/app$/);
  return key;
}

test("prior auth from intake to submission packet", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const email = `e2e-${Date.now()}@test.local`;
  const key = await signUpWithMfa(page, email);

  await page.goto("/app/cases/new");
  await page.fill("#patientName", "Synthetic Patient");
  await page.fill("#patientDob", "1968-03-14");
  await page.fill("#cptCode", "29881");
  await page.fill("#icd10", "S83.241A");
  await page.fill("#serviceDesc", "Right knee arthroscopic medial meniscectomy");
  await page.click('button:has-text("Create case")');
  await expect(page).toHaveURL(/\/app\/cases\/[0-9a-f-]{36}$/);

  // 7 MB file: larger than Vercel's 4.5 MB request limit, so it must arrive in chunks.
  const big = "Knee locks and catches weekly. MRI shows a medial meniscus tear. " + "Filler line for size.\n".repeat(330_000);
  await page.setInputFiles('input[name="files"]', { name: "big-note.txt", mimeType: "text/plain", buffer: Buffer.from(big) });
  await page.click('button:has-text("Upload")');
  await expect(page.getByText("1 document added.")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByRole("link", { name: "big-note.txt" })).toBeVisible();

  // Evidence check runs in the background; the page refreshes itself.
  await page.click('button:has-text("Run evidence check")');
  await expect(page.getByText("Re-run evidence check")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/Mock assessment of \d+ criteria/)).toBeVisible();

  await page.click('button:has-text("Draft letter")');
  const body = page.locator('textarea[name="body"]').first();
  await expect(body).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(/marked NEEDS INPUT/)).toBeVisible();
  await body.fill((await body.inputValue()).replace(/\[\[NEEDS INPUT:[^\]]*\]\]/g, "Dr. E2E Tester, MD, NPI 0000000000"));
  await page.click('button:has-text("Save changes")');
  await expect(page.getByText(/marked NEEDS INPUT/)).toBeHidden();
  await page.check('input[name="attest"]');
  await page.click('button:has-text("Sign letter")');

  const download = page.waitForEvent("download");
  await page.click("text=Download packet (PDF)");
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^PA-\d+-packet\.pdf$/);

  await page.fill("#externalRef", "PORTAL-TEST-123");
  await page.click('button:has-text("Record submission")');
  await expect(page.locator("#decision")).toBeVisible();

  // Sign out and back in: the second factor is required.
  await page.click("text=Sign out");
  await page.fill("#email", email);
  await page.fill("#password", "correct-horse-battery-9");
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/\/login\/verify/);
  await page.fill("#code", "000000");
  await page.click('button:has-text("Verify")');
  await expect(page.getByText("didn't match")).toBeVisible();
  await page.waitForTimeout(31_000); // the earlier code was already used; wait for a fresh one
  await page.fill("#code", totp(key));
  await page.click('button:has-text("Verify")');
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByText("Synthetic Patient")).toBeVisible();

  expect(errors).toEqual([]);
});
