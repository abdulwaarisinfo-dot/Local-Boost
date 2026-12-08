/**
 * Playwright tests for the review card page (/businesses/:id/review-card).
 *
 * All backend calls are mocked — no real server needed. The tests verify:
 *   1. Card renders with the business name, English text, and QR image.
 *   2. "Scan Me" button is hidden in print emulation.
 *   3. No horizontal scroll at 320 px and 375 px viewport widths.
 *   4. No browser console errors during page load.
 */
import { test, expect, Page } from "@playwright/test";

// ─── mock helpers ────────────────────────────────────────────────────────────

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
        name: "Al-Madina Cafe",
        google_review_url:
          "https://search.google.com/local/writereview?placeid=xyz",
      }),
    })
  );
}

async function mockReviewLink(page: Page) {
  await page.route("**/api/businesses/b1/review-link", (r) => {
    if (r.request().method() === "GET") {
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          slug: "abc123",
          public_url: "https://localboost.app/r/abc123",
        }),
      });
    }
    return r.continue();
  });
}

async function mockQrImage(page: Page) {
  // Return a minimal 1×1 PNG so the <img> loads without a network call.
  const minimalPng =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  await page.route("**/api/businesses/b1/review-link/qr.png", (r) =>
    r.fulfill({
      status: 200,
      contentType: "image/png",
      body: Buffer.from(minimalPng, "base64"),
    })
  );
}

async function setupPage(page: Page) {
  await mockAuth(page);
  await mockBusiness(page);
  await mockReviewLink(page);
  await mockQrImage(page);
  await page.goto("/businesses/b1/review-card");
  await page.waitForLoadState("networkidle");
}

// ─── tests ───────────────────────────────────────────────────────────────────

test.describe("review card page", () => {
  test("renders business name", async ({ page }) => {
    await setupPage(page);
    await expect(page.getByRole("heading", { name: "Al-Madina Cafe" })).toBeVisible();
  });

  test("renders English subtitle text", async ({ page }) => {
    await setupPage(page);
    await expect(
      page.getByText("Scan the QR code to review us on Google")
    ).toBeVisible();
  });


  test("renders QR code image", async ({ page }) => {
    await setupPage(page);
    const img = page.locator("[data-testid='review-qr-image']");
    await expect(img).toBeVisible();
    // Image should be rendered (naturalWidth > 0 means it loaded)
    const loaded = await img.evaluate(
      (el) => (el as HTMLImageElement).naturalWidth > 0
    );
    expect(loaded).toBe(true);
  });

  test("renders Scan Me button", async ({ page }) => {
    await setupPage(page);
    await expect(page.locator("[data-testid='scan-me-button']")).toBeVisible();
  });

  test("Scan Me button is hidden in print emulation", async ({ page }) => {
    await setupPage(page);
    // Switch to print media to trigger @media print styles.
    await page.emulateMedia({ media: "print" });
    const btn = page.locator("[data-testid='scan-me-button']");
    // The .no-print class sets display:none in print media.
    const display = await btn.evaluate(
      (el) => window.getComputedStyle(el).display
    );
    expect(display).toBe("none");
  });

  test("no horizontal scroll at 375px", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await setupPage(page);
    const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(375);
  });

  test("no horizontal scroll at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await setupPage(page);
    const scrollWidth = await page.evaluate(() => document.body.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(320);
  });

  test("no console errors on load", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    await setupPage(page);
    expect(consoleErrors).toHaveLength(0);
  });
});
