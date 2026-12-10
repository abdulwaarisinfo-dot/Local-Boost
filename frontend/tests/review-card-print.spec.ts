/**
 * Playwright print-layout tests for the review card page.
 *
 * Covers:
 *   1. Header, breadcrumb, and buttons are hidden in print media.
 *   2. page.pdf() produces exactly 1 A4 page.
 */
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
  // 1×1 transparent PNG
  const tiny1x1 = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  await page.route("**/api/businesses/b1/qr**", (r) =>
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

// ─── print layout tests ───────────────────────────────────────────────────────

test.describe("review card — print layout", () => {
  test("header is hidden in print", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    const header = page.locator("header");
    await expect(header).not.toBeVisible();
  });

  test("breadcrumb is hidden in print", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    const breadcrumb = page.locator("nav[aria-label='Breadcrumb']");
    await expect(breadcrumb).not.toBeVisible();
  });

  test("Print / Save PDF button is hidden in print", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    const printBtn = page.getByRole("button", { name: /print \/ save pdf/i });
    await expect(printBtn).not.toBeVisible();
  });

  test("generates exactly 1 A4 page as PDF", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "page.pdf() requires Chromium");
    await setupPage(page);
    const pdfBuffer = await page.pdf({ format: "A4", printBackground: true });

    // Count page tree entries in PDF binary; /Count N gives the total page count
    const pdfText = pdfBuffer.toString("binary");
    const countMatch = pdfText.match(/\/Count\s+(\d+)/);
    const pageCount = countMatch ? parseInt(countMatch[1], 10) : -1;
    expect(pageCount).toBe(1);
  });
});
