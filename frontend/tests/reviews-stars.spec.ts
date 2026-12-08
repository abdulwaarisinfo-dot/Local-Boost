/**
 * Playwright tests: Stars component on /businesses/:id/reviews.
 * Proves that a review with rating N renders exactly N filled stars and (5-N) empty.
 */
import { test, expect, Page } from "@playwright/test";

const BIZ_ID = "biz-star-test";

async function mockAuth(page: Page) {
  await page.route("**/api/auth/me", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "u1", email: "owner@example.com", created_at: "2024-01-01T00:00:00Z" }),
    })
  );
}

async function mockBusiness(page: Page) {
  await page.route(`**/api/businesses/${BIZ_ID}`, (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: BIZ_ID, name: "Star Test Shop" }),
    })
  );
}

function makeReview(rating: number) {
  return {
    id: `rev-${rating}`,
    author_name: `Reviewer ${rating}`,
    rating,
    text: `Rating ${rating} review text`,
    source: "manual",
    created_at: "2024-06-01T10:00:00Z",
  };
}

async function mockReviews(page: Page, ratings: number[]) {
  await page.route(`**/api/businesses/${BIZ_ID}/reviews`, (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(ratings.map(makeReview)),
    })
  );
}

for (const rating of [1, 2, 3, 4, 5]) {
  test(`rating ${rating}: shows ${rating} filled and ${5 - rating} empty stars`, async ({ page }) => {
    await mockAuth(page);
    await mockBusiness(page);
    await mockReviews(page, [rating]);
    await page.goto(`/businesses/${BIZ_ID}/reviews`);

    const star = page.locator(`[aria-label="${rating} out of 5 stars"]`);
    await expect(star).toBeVisible();

    const text = await star.textContent();
    expect(text).toBe("★".repeat(rating) + "☆".repeat(5 - rating));
  });
}

test("all ratings 1–5 render correct stars when shown together", async ({ page }) => {
  await mockAuth(page);
  await mockBusiness(page);
  await mockReviews(page, [1, 2, 3, 4, 5]);
  await page.goto(`/businesses/${BIZ_ID}/reviews`);

  for (const rating of [1, 2, 3, 4, 5]) {
    const star = page.locator(`[aria-label="${rating} out of 5 stars"]`);
    await expect(star).toBeVisible();
    const text = await star.textContent();
    expect(text).toBe("★".repeat(rating) + "☆".repeat(5 - rating));
  }
});
