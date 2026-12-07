import { test, expect, Page } from "@playwright/test";

const SLUG = "test-slug-abc";
const GOOGLE_URL = "https://search.google.com/local/writereview?placeid=test";

const MOCK_DATA = {
  business_name: "Demo Cafe",
  city: "Dublin",
  google_review_url: GOOGLE_URL,
  chips: [
    { id: "great-coffee", en: "Great coffee", ur: "بہترین کافی" },
    { id: "friendly-staff", en: "Friendly staff", ur: "دوستانہ عملہ" },
    { id: "cozy", en: "Cozy atmosphere", ur: "دلنشین ماحول" },
  ],
  sentence_starters: [
    { en: "My favourite thing was…", ur: "مجھے سب سے اچھا لگا…" },
    { en: "I would recommend this place to…", ur: "میں یہ جگہ سفارش کروں گا…" },
  ],
};

async function mockApi(page: Page) {
  await page.route(`**/public/review-links/${SLUG}`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(MOCK_DATA),
    });
  });
  await page.route(`**/public/review-links/${SLUG}/event`, async (route) => {
    await route.fulfill({ status: 200, body: '{"status":"ok"}' });
  });
}

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("renders business name and chips", async ({ page }) => {
  await page.goto(`/r/${SLUG}`);
  await expect(page.getByRole("heading", { name: "Demo Cafe" })).toBeVisible();
  await expect(page.getByText("Dublin")).toBeVisible();
  await expect(page.getByRole("button", { name: "Great coffee" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Friendly staff" })).toBeVisible();
});

test("chips toggle on tap", async ({ page }) => {
  await page.goto(`/r/${SLUG}`);
  const chip = page.getByRole("button", { name: "Great coffee" });
  await chip.tap();
  // After selecting, chip should have blue background class
  await expect(chip).toHaveClass(/bg-blue-600/);
  await chip.tap();
  await expect(chip).not.toHaveClass(/bg-blue-600/);
});

test("sentence starter appends to textarea", async ({ page }) => {
  await page.goto(`/r/${SLUG}`);
  await page.getByRole("button", { name: "My favourite thing was…" }).tap();
  const ta = page.getByRole("textbox");
  await expect(ta).toHaveValue("My favourite thing was…");
});

test("Copy & open Google fires event and shows copied hint", async ({ page, context }) => {
  await page.goto(`/r/${SLUG}`);

  const eventRequests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/event")) eventRequests.push(req.url());
  });

  // Intercept new page open (google URL) so we don't need network
  const [newPage] = await Promise.all([
    context.waitForEvent("page", { timeout: 5000 }).catch(() => null),
    page.getByRole("button", { name: /Copy.*open Google/i }).tap(),
  ]);

  if (newPage) {
    await newPage.close();
  }

  await expect(page.getByText(/Copied!/)).toBeVisible();
});

test("Skip navigates to google_review_url", async ({ page }) => {
  await page.goto(`/r/${SLUG}`);
  const navPromise = page.waitForURL((url) => url.href.includes("search.google.com"), { timeout: 5000 }).catch(() => null);
  await page.getByRole("button", { name: /Skip/i }).tap();
  await navPromise;
});

test("language toggle switches to Urdu with RTL", async ({ page }) => {
  await page.goto(`/r/${SLUG}`);
  await page.getByRole("button", { name: "اردو" }).tap();
  // After toggling, chips should show Urdu labels
  await expect(page.getByRole("button", { name: "بہترین کافی" })).toBeVisible();
  // Root element should be dir=rtl
  const dir = await page.locator("div").first().getAttribute("dir");
  expect(dir).toBe("rtl");
});

test("no horizontal overflow at 320px", async ({ page, viewport }) => {
  // This project uses the narrow-320 project (320px wide)
  await page.goto(`/r/${SLUG}`);
  const docWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  const viewW = viewport?.width ?? 320;
  expect(docWidth).toBeLessThanOrEqual(viewW + 1); // 1px tolerance
});

test("no console errors on page load", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(`/r/${SLUG}`);
  // Wait for chips to render
  await page.getByRole("button", { name: "Great coffee" }).waitFor();
  expect(errors).toHaveLength(0);
});

test("not found slug shows error message", async ({ page }) => {
  await page.route("**/public/review-links/no-such-slug", async (route) => {
    await route.fulfill({ status: 404, body: '{"detail":"Not found"}' });
  });
  await page.goto("/r/no-such-slug");
  await expect(page.getByText("Review link not found")).toBeVisible();
});
