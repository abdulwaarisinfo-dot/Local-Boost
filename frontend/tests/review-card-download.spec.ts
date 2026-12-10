/**
 * Playwright tests for the Download PNG and Download PDF buttons
 * on the review card page.
 *
 * Covers:
 *   1. Download PNG triggers a download with the correct filename.
 *   2. Downloaded PNG has ≥3× the screen card width (3× pixel ratio).
 *   3. Download PDF triggers a download with the correct filename.
 *   4. Downloaded PDF has exactly 1 page.
 *   5. Both download buttons are hidden in print media.
 *   6. Print / Save PDF button is still present on screen.
 */
import fs from "fs";
import { test, expect, Page } from "@playwright/test";

// ─── mock helpers (mirrors review-card-page.spec.ts) ─────────────────────────

async function mockAuth(page: Page) {
  await page.route("**/api/auth/me", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "u1",
        email: "test@example.com",
        created_at: "2024-01-01T00:00:00Z",
      }),
    })
  );
}

async function mockBusiness(page: Page) {
  await page.route("**/api/businesses/b1", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "b1",
        name: "Demo Café",
        google_review_url: "https://g.page/r/abc/review",
        review_url_slug: "demo-cafe",
      }),
    })
  );
}

async function mockReviewLink(page: Page) {
  await page.route("**/api/businesses/b1/review-link", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        slug: "demo-cafe",
        url: "https://localboost.app/r/demo-cafe",
      }),
    })
  );
}

async function mockSlugCheck(page: Page, available: boolean) {
  await page.route("**/api/businesses/b1/review-link/check**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ available }),
    })
  );
}

async function mockQr(page: Page) {
  // 1×1 transparent PNG (minimal valid QR stand-in for tests)
  const tiny1x1 = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  // Match /api/businesses/b1/review-link/qr.png (with optional cache-bust params)
  await page.route("**/api/businesses/b1/review-link/qr**", (r) =>
    r.fulfill({ status: 200, contentType: "image/png", body: tiny1x1 })
  );
}

async function setupPage(page: Page) {
  await mockAuth(page);
  await mockBusiness(page);
  await mockReviewLink(page);
  await mockSlugCheck(page, true);
  await mockQr(page);
  await page.goto("/businesses/b1/review-card");
  await page.waitForLoadState("networkidle");
}

// ─── helpers ─────────────────────────────────────────────────────────────────

/** Read PNG IHDR dimensions from the binary header. */
function pngDimensions(buf: Buffer): { width: number; height: number } {
  // PNG signature: 8 bytes; IHDR chunk: 4 (len) + 4 (type) + 4 (width) + 4 (height)
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

/** Count pages in a PDF buffer via /Count entry in the page tree. */
function pdfPageCount(buf: Buffer): number {
  const text = buf.toString("binary");
  const m = text.match(/\/Count\s+(\d+)/);
  return m ? parseInt(m[1], 10) : -1;
}

// ─── download tests ───────────────────────────────────────────────────────────

test.describe("review card — download buttons", () => {
  test("Download PNG triggers download with correct filename", async ({ page }) => {
    await setupPage(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("demo-cafe-review-card.png");
  });

  test("Downloaded PNG has ≥3× screen card width", async ({ page, browserName }) => {
    // html-to-image's canvas rendering requires Chromium
    test.skip(browserName === "webkit", "html-to-image canvas capture requires Chromium");
    await setupPage(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PNG" }).click(),
    ]);
    const filePath = await download.path();
    expect(filePath).not.toBeNull();
    const buf = fs.readFileSync(filePath!);
    const { width, height } = pngDimensions(buf);
    // Card is max-w-xs (320 px) on screen; at pixelRatio 3 → ≥960 px
    expect(width).toBeGreaterThanOrEqual(960);
    // Card is portrait (taller than wide)
    expect(height).toBeGreaterThan(width);
  });

  test("Download PDF triggers download with correct filename", async ({ page }) => {
    await setupPage(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PDF" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("demo-cafe-review-card.pdf");
  });

  test("Downloaded PDF has exactly 1 page", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "html-to-image canvas capture requires Chromium");
    await setupPage(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PDF" }).click(),
    ]);
    const filePath = await download.path();
    expect(filePath).not.toBeNull();
    const buf = fs.readFileSync(filePath!);
    expect(pdfPageCount(buf)).toBe(1);
  });

  test("Download PNG and PDF buttons are hidden in print", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("button", { name: "Download PNG" })).not.toBeVisible();
    await expect(page.getByRole("button", { name: "Download PDF" })).not.toBeVisible();
  });

  test("Print / Save PDF button is still present on screen", async ({ page }) => {
    await setupPage(page);
    await expect(page.getByRole("button", { name: "Print / Save PDF" })).toBeVisible();
  });

});
