/**
 * Full-stack rating test: NO API mocks.
 * Requires the backend running at localhost:8000 (see start_backend.py).
 * Sets up user+business via the real API, injects the auth cookie into the
 * browser, then exercises the form and checks the rendered stars.
 *
 * Run with:
 *   PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/opt/pw-browsers/chromium \
 *   npx playwright test reviews-fullstack --project=chromium --reporter=line
 */
import { test, expect } from "@playwright/test";

const API = "http://localhost:8000";
const EMAIL = `e2e_${Date.now()}@test.com`;
const PASSWORD = "securepassword123";

let bizId = "";
let authCookie = "";

test.beforeAll(async () => {
  // Register + create business via real backend API (Node fetch, no browser)
  const reg = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  if (!reg.ok) throw new Error(`register failed: ${reg.status}`);
  // Extract the auth cookie
  const setCookie = reg.headers.get("set-cookie") ?? "";
  const match = setCookie.match(/session=([^;]+)/);
  if (!match) throw new Error(`No session cookie in register response. set-cookie: ${setCookie}`);
  authCookie = match[1];

  // Create business using the same cookie
  const bizResp = await fetch(`${API}/businesses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Cookie": `session=${authCookie}`,
    },
    body: JSON.stringify({
      name: "Fullstack Test Shop",
      category: "cafe",
      address: "1 Main St",
      city: "Lahore",
      country: "Pakistan",
      phone: "+923001234567",
      service_area: "Lahore",
      google_review_url: "https://search.google.com/local/writereview?placeid=abc",
    }),
  });
  if (!bizResp.ok) {
    const err = await bizResp.text();
    throw new Error(`create biz failed: ${bizResp.status} ${err}`);
  }
  bizId = (await bizResp.json()).id;
});

test.beforeEach(async ({ context }) => {
  // Inject the real auth cookie into the browser context
  await context.addCookies([{
    name: "session",
    value: authCookie,
    domain: "localhost",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  }]);
});

test("submitting ratings 1–5 via the form renders correct stars", async ({ page }) => {
  await page.goto(`/businesses/${bizId}/reviews`);
  // Wait for the page to load
  await expect(page.locator("h1").first()).toBeVisible({ timeout: 10_000 });

  // Before: form defaults to 5 stars
  await page.screenshot({ path: "test-results/fs-before-any-submit.png", fullPage: false });

  for (const targetRating of [1, 2, 3, 4, 5]) {
    // Click the target star in the picker
    await page.getByRole("button", { name: `${targetRating} star${targetRating !== 1 ? "s" : ""}` }).click();

    // Fill required text field
    await page.locator("form textarea").fill(`Rating ${targetRating} review text`);

    // Submit
    await page.getByRole("button", { name: "Add review" }).click();

    // The new review card should appear in the list
    const starSpan = page.locator(`[aria-label="${targetRating} out of 5 stars"]`).first();
    await expect(starSpan).toBeVisible({ timeout: 5_000 });
    const starText = await starSpan.textContent();
    expect(
      starText,
      `After submitting rating=${targetRating}: rendered stars "${starText}"`,
    ).toBe("★".repeat(targetRating) + "☆".repeat(5 - targetRating));
    // Screenshot after each submission to document correct display
    await page.screenshot({ path: `test-results/fs-after-rating-${targetRating}.png`, fullPage: false });
  }
});

test("loading existing reviews from API renders correct stars", async ({ page }) => {
  // POST five reviews with known ratings via the real API
  const ratings = [1, 2, 3, 4, 5];
  for (const rating of ratings) {
    const r = await fetch(`${API}/businesses/${bizId}/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Cookie": `session=${authCookie}`,
      },
      body: JSON.stringify({
        author_name: `API User ${rating}`,
        rating,
        text: `API-submitted review with rating ${rating}`,
      }),
    });
    expect(r.ok).toBe(true);
  }

  // Load the page and verify each star span
  await page.goto(`/businesses/${bizId}/reviews`);
  await expect(page.locator("h1").first()).toBeVisible({ timeout: 10_000 });

  // All 5 ratings must appear somewhere in the review list
  for (const rating of ratings) {
    const starSpan = page.locator(`[aria-label="${rating} out of 5 stars"]`).first();
    await expect(starSpan).toBeVisible({ timeout: 5_000 });
    const text = await starSpan.textContent();
    expect(
      text,
      `Review with rating=${rating}: star text is "${text}"`,
    ).toBe("★".repeat(rating) + "☆".repeat(5 - rating));
  }
});
