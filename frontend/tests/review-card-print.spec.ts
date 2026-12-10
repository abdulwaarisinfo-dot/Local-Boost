/**
 * Playwright print-layout tests for the review card page.
 *
 * Covers:
 *   1. Header, breadcrumb, and buttons are hidden in print media.
 *   2. page.pdf() produces exactly 1 A4 page.
 *   3. Cream card background (#F9F5EE) is applied in print (color forcing works).
 *   4. Blue Scan Me pill (bg-blue-600 = #2563EB) is applied in print.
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

  test("cream card background (#F9F5EE) is applied in print", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    // The card has style={{ backgroundColor: "#F9F5EE" }} and
    // * { print-color-adjust: exact !important } forces it to render
    const cardBg = await page
      .locator('[data-testid="review-qr-image"]')
      .locator("xpath=ancestor::div[@style]")
      .first()
      .evaluate((el) => window.getComputedStyle(el).backgroundColor);
    // rgb(249, 245, 238) === #F9F5EE
    expect(cardBg).toBe("rgb(249, 245, 238)");
  });

  test("blue Scan Me pill (bg-blue-600) is applied in print", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    // Tailwind bg-blue-600 = #2563EB = rgb(37, 99, 235)
    const pillBg = await page
      .locator('[data-testid="scan-me-pill"]')
      .evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(pillBg).toBe("rgb(37, 99, 235)");
  });
});
