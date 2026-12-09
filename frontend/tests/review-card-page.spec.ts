/**
 * Playwright tests for the review card page — Milestone 2.7.
 *
 * All backend calls are mocked.  The tests cover:
 *   1. Card content: business name, English subtitle, Urdu line, QR image.
 *   2. Scan Me pill visible in screen AND print emulation (non-interactive).
 *   3. No horizontal scroll at 320 px and 375 px.
 *   4. Slug editor: view, edit, availability indicator, save, cancel.
 *   5. No browser console errors on load.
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

const REVIEW_LINK = {
  slug: "al-madina-cafe",
  public_url: "http://localhost:3000/r/al-madina-cafe",
};

async function mockReviewLink(page: Page, link = REVIEW_LINK) {
  await page.route("**/api/businesses/b1/review-link", (r) => {
    const method = r.request().method();
    if (method === "GET") {
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(link),
      });
    }
    if (method === "PATCH") {
      // Echo back whatever slug was sent
      const body = JSON.parse(r.request().postData() ?? "{}");
      const updated = { ...link, slug: body.slug, public_url: `http://localhost:3000/r/${body.slug}` };
      return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(updated) });
    }
    return r.continue();
  });
}

async function mockSlugCheck(page: Page, available = true, reason?: string) {
  await page.route("**/api/businesses/b1/review-link/slug/check**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ available, reason: reason ?? null }),
    })
  );
}

const minimalPng =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

async function mockQr(page: Page) {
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
  await mockSlugCheck(page, true);
  await mockQr(page);
  await page.goto("/businesses/b1/review-card");
  await page.waitForLoadState("networkidle");
}

// ─── card content ─────────────────────────────────────────────────────────────

test.describe("review card — content", () => {
  test("renders business name in heading", async ({ page }) => {
    await setupPage(page);
    await expect(page.getByRole("heading", { name: "Al-Madina Cafe" })).toBeVisible();
  });

  test("renders English subtitle", async ({ page }) => {
    await setupPage(page);
    await expect(
      page.getByText("Scan the QR code to review us on Google")
    ).toBeVisible();
  });

  test("renders Urdu line with lang=ur attribute", async ({ page }) => {
    await setupPage(page);
    const el = page.locator("[data-testid='urdu-line']");
    await expect(el).toBeVisible();
    await expect(el).toHaveAttribute("lang", "ur");
    const text = await el.textContent();
    expect(text).toContain("اسکین");
  });

  test("renders QR image that loads", async ({ page }) => {
    await setupPage(page);
    const img = page.locator("[data-testid='review-qr-image']");
    await expect(img).toBeVisible();
    const loaded = await img.evaluate(
      (el) => (el as HTMLImageElement).naturalWidth > 0
    );
    expect(loaded).toBe(true);
  });
});

// ─── Scan Me pill ─────────────────────────────────────────────────────────────

test.describe("review card — Scan Me pill", () => {
  test("Scan Me pill is visible in screen mode", async ({ page }) => {
    await setupPage(page);
    await expect(page.locator("[data-testid='scan-me-pill']")).toBeVisible();
  });

  test("Scan Me pill is visible in print emulation", async ({ page }) => {
    await setupPage(page);
    await page.emulateMedia({ media: "print" });
    const pill = page.locator("[data-testid='scan-me-pill']");
    const display = await pill.evaluate(
      (el) => window.getComputedStyle(el).display
    );
    // Must NOT be "none" in print — pill is intentionally in the printed card
    expect(display).not.toBe("none");
  });

  test("Scan Me pill is non-interactive (no href, not a button)", async ({ page }) => {
    await setupPage(page);
    const pill = page.locator("[data-testid='scan-me-pill']");
    const tag = await pill.evaluate((el) => el.tagName.toLowerCase());
    expect(["a", "button"]).not.toContain(tag);
  });
});

// ─── responsive layout ────────────────────────────────────────────────────────

test.describe("review card — no horizontal scroll", () => {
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
});

// ─── slug editor ─────────────────────────────────────────────────────────────

test.describe("review card — slug editor", () => {
  test("current slug URL is displayed", async ({ page }) => {
    await setupPage(page);
    const display = page.locator("[data-testid='slug-display']");
    await expect(display).toBeVisible();
    await expect(display).toContainText("al-madina-cafe");
  });

  test("Edit button opens the slug input", async ({ page }) => {
    await setupPage(page);
    await page.locator("[data-testid='slug-edit-btn']").click();
    await expect(page.locator("[data-testid='slug-input']")).toBeVisible();
  });

  test("typing shows availability indicator", async ({ page }) => {
    await setupPage(page);
    await page.locator("[data-testid='slug-edit-btn']").click();
    await page.locator("[data-testid='slug-input']").fill("my-new-slug");
    // Wait for the debounce + mock response
    await expect(page.locator("[data-testid='slug-avail']")).toContainText("available", { timeout: 2000 });
  });

  test("Save button updates the displayed URL", async ({ page }) => {
    await setupPage(page);
    await page.locator("[data-testid='slug-edit-btn']").click();
    await page.locator("[data-testid='slug-input']").fill("new-custom-slug");
    await expect(page.locator("[data-testid='slug-avail']")).toContainText("available", { timeout: 2000 });
    await page.locator("[data-testid='slug-save-btn']").click();
    await expect(page.locator("[data-testid='slug-display']")).toContainText("new-custom-slug", { timeout: 3000 });
  });

  test("Cancel closes the editor without changing the slug", async ({ page }) => {
    await setupPage(page);
    await page.locator("[data-testid='slug-edit-btn']").click();
    await page.locator("[data-testid='slug-input']").fill("something-else");
    await page.locator("[data-testid='slug-cancel-btn']").click();
    await expect(page.locator("[data-testid='slug-input']")).not.toBeVisible();
    await expect(page.locator("[data-testid='slug-display']")).toContainText("al-madina-cafe");
  });
});

// ─── console errors ───────────────────────────────────────────────────────────

test.describe("review card — no console errors", () => {
  test("no console errors on load", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await setupPage(page);
    expect(errors).toHaveLength(0);
  });
});
