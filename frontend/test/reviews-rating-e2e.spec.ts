/**
 * End-to-end rating path test.
 * Mocks auth/business/GET-reviews but NOT the POST — intercepts it to read
 * the actual payload the form sends.  Also renders the returned review and
 * checks the Stars display.
 *
 * Run with: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium npx playwright test reviews-rating-e2e
 */
import { test, expect, Page } from "@playwright/test";

const BIZ_ID = "biz-rating-e2e";

async function setupRoutes(page: Page, capturedPayloads: unknown[]) {
  await page.route("**/api/auth/me", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "u1", email: "owner@test.com", created_at: "2024-01-01T00:00:00Z" }),
    })
  );

  // Business metadata (must NOT match /reviews sub-path)
  await page.route(`**/api/businesses/${BIZ_ID}`, (r) => {
    if (r.request().url().includes("/reviews")) return r.continue();
    return r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: BIZ_ID, name: "Rating E2E Shop" }),
    });
  });

  // Reviews list (GET) + submission (POST) on the same URL
  await page.route(`**/api/businesses/${BIZ_ID}/reviews`, async (r) => {
    if (r.request().method() === "GET") {
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([]),
      });
    }
    if (r.request().method() === "POST") {
      const payload = JSON.parse(r.request().postData() ?? "{}") as { rating?: number; text?: string; author_name?: string | null };
      capturedPayloads.push(payload);
      return r.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          id: `rev-${capturedPayloads.length}`,
          author_name: payload.author_name ?? null,
          rating: payload.rating,       // echo back exactly what was sent
          text: payload.text ?? "",
          source: "manual",
          created_at: "2024-06-01T10:00:00Z",
        }),
      });
    }
    return r.continue();
  });
}

for (const targetRating of [1, 2, 3, 4]) {
  test(`star picker submits rating ${targetRating} and Stars renders ${targetRating} filled`, async ({ page }) => {
    const payloads: unknown[] = [];
    await setupRoutes(page, payloads);

    await page.goto(`/businesses/${BIZ_ID}/reviews`);

    // Screenshot: initial state (all 5 stars yellow because default=5)
    await page.screenshot({ path: `test-results/before-rating-${targetRating}.png`, fullPage: false });

    // Click the target star
    await page.getByRole("button", { name: `${targetRating} star${targetRating !== 1 ? "s" : ""}` }).click();

    // After click: stars 1–targetRating should be yellow, rest gray
    for (let n = 1; n <= 5; n++) {
      const btn = page.getByRole("button", { name: `${n} star${n !== 1 ? "s" : ""}` });
      if (n <= targetRating) {
        await expect(btn).toHaveClass(/text-yellow-400/);
      } else {
        await expect(btn).toHaveClass(/text-gray-300/);
      }
    }

    // Fill required text field and submit
    // The textarea has no accessible name, so target it directly
    await page.locator("form textarea").fill(`Rating ${targetRating} review`);
    await page.getByRole("button", { name: "Add review" }).click();

    // Wait for the submitted review card to appear
    const starSpan = page.locator(`[aria-label="${targetRating} out of 5 stars"]`);
    await expect(starSpan).toBeVisible({ timeout: 5000 });

    // Screenshot: after submission
    await page.screenshot({ path: `test-results/after-rating-${targetRating}.png`, fullPage: false });

    // The POST payload must have the correct rating — this is the key assertion
    const posted = (payloads[0] as { rating?: number })?.rating;
    expect(posted, `POST body had rating=${posted} but expected ${targetRating}`).toBe(targetRating);

    // The Stars component must render exactly N filled + (5-N) empty
    const starText = await starSpan.textContent();
    expect(starText).toBe("★".repeat(targetRating) + "☆".repeat(5 - targetRating));
  });
}
