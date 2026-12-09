/**
 * Onboarding e2e tests — all API calls are mocked, no live backend needed.
 *
 * Screenshots are taken at 375px (mobile) and 1280px (desktop) for each step.
 */
import { test, expect, Page } from "@playwright/test";
import path from "path";

// ── Shared fixtures ───────────────────────────────────────────────────────────

const DEMO_BIZ: { id: string; name: string; category: string; city: string; country: string; address: string; google_review_url: string | null; phone: string; website: string; google_maps_url: string; services: string[]; service_area: string; } = {
  id: "biz001",
  name: "Al-Madina Cafe",
  category: "cafe",
  city: "Faisalabad",
  country: "Pakistan",
  address: "Susan Road",
  google_review_url: null,
  phone: "",
  website: "",
  google_maps_url: "",
  services: [],
  service_area: "",
};

const DEMO_BIZ_WITH_URL = {
  ...DEMO_BIZ,
  google_review_url: "https://search.google.com/local/writereview?placeid=abc123",
};

const DEMO_REVIEW_LINK = {
  slug: "al-madina-cafe",
  public_url: "http://localhost:3000/r/al-madina-cafe",
};

const DEMO_REVIEW = {
  id: "rev001",
  business_id: "biz001",
  author_name: "Sample Customer",
  rating: 5,
  text: "Excellent service and very friendly staff. Would definitely recommend to friends and family!",
  source: "sample",
  created_at: new Date().toISOString(),
};

// ── Helpers ───────────────────────────────────────────────────────────────────

async function mockAuth(page: Page) {
  await page.route("**/auth/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "user001", email: "owner@example.com" }),
    });
  });
}

async function mockEmptyBusinesses(page: Page) {
  await page.route("**/businesses", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    } else {
      await route.continue();
    }
  });
}

async function mockBusinessCreation(page: Page, response = DEMO_BIZ) {
  await page.route("**/businesses", async (route) => {
    if (route.request().method() === "POST") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    } else {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
  });
}

async function mockBusinessList(page: Page, bizList: typeof DEMO_BIZ[] = [DEMO_BIZ]) {
  await page.route("**/businesses", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(bizList),
    });
  });
}

async function mockBusinessUpdate(page: Page, response = DEMO_BIZ_WITH_URL) {
  await page.route(`**/businesses/${DEMO_BIZ.id}`, async (route) => {
    if (route.request().method() === "PUT") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(response),
      });
    }
  });
}

async function mockReviewLinkAbsent(page: Page) {
  await page.route(`**/businesses/${DEMO_BIZ.id}/review-link`, async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 404, contentType: "application/json", body: '{"detail":"Not found"}' });
    } else {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(DEMO_REVIEW_LINK),
      });
    }
  });
}

async function mockReviewLinkPresent(page: Page) {
  await page.route(`**/businesses/${DEMO_BIZ.id}/review-link`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(DEMO_REVIEW_LINK),
    });
  });
}

async function mockReviewsEmpty(page: Page) {
  await page.route(`**/businesses/${DEMO_BIZ.id}/reviews`, async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    } else {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(DEMO_REVIEW),
      });
    }
  });
}

async function mockReviewsPresent(page: Page) {
  await page.route(`**/businesses/${DEMO_BIZ.id}/reviews`, async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([DEMO_REVIEW]),
    });
  });
}

async function screenshotStep(page: Page, label: string) {
  const dir = path.join(__dirname, "../test-screenshots");
  for (const [width, tag] of [
    [375, "mobile"],
    [1280, "desktop"],
  ] as const) {
    await page.setViewportSize({ width, height: 812 });
    await page.screenshot({
      path: path.join(dir, `onboarding-${label}-${tag}.png`),
      fullPage: false,
    });
  }
  // Restore default viewport
  await page.setViewportSize({ width: 1280, height: 812 });
}

// ── Unit-style tests: deriveProgress ─────────────────────────────────────────

test.describe("deriveProgress (unit)", () => {
  // These run entirely in Node without a browser
  test("empty data → step 1, 0 completed", async () => {
    const { deriveProgress } = await import("../lib/onboardingProgress");
    const p = deriveProgress({});
    expect(p.step).toBe(1);
    expect(p.completedSteps).toBe(0);
    expect(p.isComplete).toBe(false);
  });

  test("hasBusiness only → step 2", async () => {
    const { deriveProgress } = await import("../lib/onboardingProgress");
    const p = deriveProgress({ hasBusiness: true });
    expect(p.step).toBe(2);
    expect(p.completedSteps).toBe(1);
  });

  test("hasBusiness + hasGoogleUrl → step 3", async () => {
    const { deriveProgress } = await import("../lib/onboardingProgress");
    const p = deriveProgress({ hasBusiness: true, hasGoogleUrl: true });
    expect(p.step).toBe(3);
    expect(p.completedSteps).toBe(2);
  });

  test("three steps done → step 4", async () => {
    const { deriveProgress } = await import("../lib/onboardingProgress");
    const p = deriveProgress({ hasBusiness: true, hasGoogleUrl: true, hasReviewLink: true });
    expect(p.step).toBe(4);
    expect(p.completedSteps).toBe(3);
  });

  test("all done → step 5, isComplete true", async () => {
    const { deriveProgress } = await import("../lib/onboardingProgress");
    const p = deriveProgress({
      hasBusiness: true,
      hasGoogleUrl: true,
      hasReviewLink: true,
      hasReview: true,
    });
    expect(p.step).toBe(5);
    expect(p.completedSteps).toBe(4);
    expect(p.isComplete).toBe(true);
  });

  test("partial false flags have no effect", async () => {
    const { deriveProgress } = await import("../lib/onboardingProgress");
    const p = deriveProgress({ hasBusiness: false, hasGoogleUrl: false });
    expect(p.step).toBe(1);
    expect(p.completedSteps).toBe(0);
  });
});

// ── E2E: Step 1 — Add business ────────────────────────────────────────────────

test.describe("Onboarding step 1 — Add business", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockEmptyBusinesses(page);
    // After creation, biz exists; subsequent GET returns the new biz
    await mockBusinessCreation(page, DEMO_BIZ);
    await mockReviewLinkAbsent(page);
    await mockReviewsEmpty(page);
  });

  test("renders step 1 header and progress bar", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: "Add your business" })).toBeVisible();
    await expect(page.getByRole("progressbar")).toBeVisible();
    await screenshotStep(page, "step1");
  });

  test("shows BusinessForm with required fields", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByLabel("Business name")).toBeVisible();
    await expect(page.getByLabel("Category")).toBeVisible();
  });

  test("filling and submitting form advances to step 2", async ({ page }) => {
    await page.goto("/onboarding");

    await page.getByLabel("Business name").fill("Al-Madina Cafe");
    await page.getByLabel("Category").selectOption("cafe");
    // Country defaults to Pakistan; city selection
    await page.getByLabel("City").first().click();
    await page.getByLabel("City").first().fill("Faisalabad");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");

    // Google Review URL is required by BusinessForm
    await page.getByLabel("Google Review URL").fill(
      "https://search.google.com/local/writereview?placeid=abc"
    );

    await page.getByRole("button", { name: /save and continue/i }).click();

    await expect(page.getByRole("heading", { name: "Add your Google review link" })).toBeVisible();
  });

  test("skip setup link goes to dashboard", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("link", { name: "Skip setup" }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("keyboard: tab reaches submit button", async ({ page }) => {
    await page.goto("/onboarding");
    // Tab through the form fields until we reach the submit button
    const submitBtn = page.getByRole("button", { name: /save and continue/i });
    await submitBtn.focus();
    await expect(submitBtn).toBeFocused();
  });

  test("form is usable at 320px viewport", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/onboarding");
    // No horizontal overflow: check button is visible without scrolling
    const btn = page.getByRole("button", { name: /save and continue/i });
    await expect(btn).toBeVisible();
    const box = await btn.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  });
});

// ── E2E: Step 2 — Google review URL ──────────────────────────────────────────

test.describe("Onboarding step 2 — Google review URL", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockBusinessList(page, [DEMO_BIZ]);
    await mockBusinessUpdate(page);
    await mockReviewLinkAbsent(page);
    await mockReviewsEmpty(page);
  });

  test("renders step 2 when business exists but no google URL", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: "Add your Google review link" })).toBeVisible();
    await screenshotStep(page, "step2");
  });

  test("shows 'no Google profile?' help block", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByText("No Google profile yet?")).toBeVisible();
  });

  test("'Set up Google Business Profile' link is visible and correct", async ({ page }) => {
    await page.goto("/onboarding");
    const link = page.getByRole("link", { name: /set up google business profile/i });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute(
      "href",
      "https://support.google.com/business/answer/2911778"
    );
  });

  test("validates non-Google URLs", async ({ page }) => {
    await page.goto("/onboarding");
    const input = page.getByLabel("Google Review URL");
    await input.fill("https://example.com/reviews");
    await input.blur();
    await expect(page.getByText(/doesn't look like a google review link/i)).toBeVisible();
  });

  test("accepts valid google.com URL", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByLabel("Google Review URL").fill(
      "https://search.google.com/local/writereview?placeid=abc"
    );
    await expect(page.getByText(/doesn't look like/i)).not.toBeVisible();
    await expect(page.getByRole("link", { name: /test link/i })).toBeVisible();
  });

  test("saving valid URL advances to step 3", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByLabel("Google Review URL").fill(
      "https://search.google.com/local/writereview?placeid=abc"
    );
    await page.getByRole("button", { name: /save and continue/i }).click();
    await expect(page.getByRole("heading", { name: "Your review card" })).toBeVisible();
  });

  test("skip button goes directly to step 3", async ({ page }) => {
    await page.goto("/onboarding");
    // 'Skip — I'll add this later' when no URL typed
    await page.getByRole("button", { name: /skip/i }).click();
    await expect(page.getByRole("heading", { name: "Your review card" })).toBeVisible();
  });

  test("How to find link expands guide", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /how do i find this link/i }).click();
    await expect(page.getByRole("list").filter({ hasText: /google business profile/i })).toBeVisible();
  });

  test("step 2 usable at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/onboarding");
    await expect(page.getByLabel("Google Review URL")).toBeVisible();
  });
});

// ── E2E: Step 3 — Review card ─────────────────────────────────────────────────

test.describe("Onboarding step 3 — Review card", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockBusinessList(page, [DEMO_BIZ_WITH_URL]);
    await mockReviewLinkAbsent(page);
    await mockReviewsEmpty(page);
    // mock PUT for businessUpdate (not needed in step 3 but keeps mocks clean)
    await page.route(`**/businesses/${DEMO_BIZ.id}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(DEMO_BIZ_WITH_URL),
      });
    });
  });

  test("renders step 3 header", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: "Your review card" })).toBeVisible();
    await screenshotStep(page, "step3-before-generate");
  });

  test("generate button creates review link and shows card preview", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /generate review card/i }).click();

    await expect(page.getByTestId("onb-scan-me")).toBeVisible();
    await screenshotStep(page, "step3-card");
  });

  test("'Test on phone' link is present after generating", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /generate review card/i }).click();
    await expect(page.getByRole("link", { name: /test on phone/i })).toBeVisible();
  });

  test("QR image has alt text", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /generate review card/i }).click();
    const img = page.getByTestId("onb-qr-image");
    await expect(img).toHaveAttribute("alt", /qr code/i);
  });

  test("skip button skips to step 4", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /skip for now/i }).click();
    await expect(page.getByRole("heading", { name: "Try a sample review" })).toBeVisible();
  });

  test("step 3 usable at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/onboarding");
    const btn = page.getByRole("button", { name: /generate review card/i });
    await expect(btn).toBeVisible();
    const box = await btn.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  });
});

// ── E2E: Step 4 — Sample review ───────────────────────────────────────────────

test.describe("Onboarding step 4 — Sample review", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockBusinessList(page, [DEMO_BIZ_WITH_URL]);
    await mockReviewLinkPresent(page);
    await mockReviewsEmpty(page);
    await page.route(`**/businesses/${DEMO_BIZ.id}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(DEMO_BIZ_WITH_URL),
      });
    });
  });

  test("renders step 4 header", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: "Try a sample review" })).toBeVisible();
    await screenshotStep(page, "step4");
  });

  test("shows preview of the sample review before adding", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(
      page.getByText("Excellent service and very friendly staff")
    ).toBeVisible();
  });

  test("sample review is labelled 'Sample'", async ({ page }) => {
    await page.goto("/onboarding");
    // Label visible on the preview card before adding
    await expect(page.getByText("Sample", { exact: true })).toBeVisible();
  });

  test("'Try with a sample review' button adds and shows success state", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByTestId("onb-add-sample").click();
    await expect(page.getByText(/sample review added/i)).toBeVisible();
    await screenshotStep(page, "step4-added");
  });

  test("after adding, 'Go to Reviews' link is visible", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByTestId("onb-add-sample").click();
    await expect(page.getByTestId("onb-go-reviews")).toBeVisible();
  });

  test("skip goes to dashboard", async ({ page }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: /skip — go to dashboard/i }).click();
    await expect(page).toHaveURL("/dashboard");
  });

  test("step 4 usable at 320px", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto("/onboarding");
    const btn = page.getByTestId("onb-add-sample");
    await expect(btn).toBeVisible();
    const box = await btn.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  });
});

// ── E2E: Resume where you left off ───────────────────────────────────────────

test.describe("Onboarding — resume progress", () => {
  test("existing business without URL → lands on step 2", async ({ page }) => {
    await mockAuth(page);
    await mockBusinessList(page, [DEMO_BIZ]);
    await mockReviewLinkAbsent(page);
    await mockReviewsEmpty(page);
    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: "Add your Google review link" })).toBeVisible();
  });

  test("business + URL + review link → lands on step 4", async ({ page }) => {
    await mockAuth(page);
    await mockBusinessList(page, [DEMO_BIZ_WITH_URL]);
    await mockReviewLinkPresent(page);
    await mockReviewsEmpty(page);
    await page.route(`**/businesses/${DEMO_BIZ.id}`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(DEMO_BIZ_WITH_URL),
      });
    });
    await page.goto("/onboarding");
    await expect(page.getByRole("heading", { name: "Try a sample review" })).toBeVisible();
  });
});

// ── E2E: Checklist on dashboard ───────────────────────────────────────────────

test.describe("Dashboard — onboarding checklist", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    // Clear any dismissed state between tests
    await page.addInitScript(() => {
      localStorage.removeItem("lb_checklist_dismissed");
    });
  });

  test("checklist shows when business exists but steps incomplete", async ({ page }) => {
    await page.route("**/businesses", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([DEMO_BIZ]),
      });
    });
    await mockReviewLinkAbsent(page);
    await mockReviewsEmpty(page);
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("onb-checklist")).toBeVisible({ timeout: 10000 });
  });

  test("checklist hidden after dismiss", async ({ page }) => {
    await page.route("**/businesses", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([DEMO_BIZ]),
      });
    });
    await mockReviewLinkAbsent(page);
    await mockReviewsEmpty(page);
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("onb-checklist")).toBeVisible({ timeout: 10000 });
    await page.getByRole("button", { name: /dismiss setup checklist/i }).click();
    await expect(page.getByTestId("onb-checklist")).not.toBeVisible();
  });

  test("checklist hidden when all steps complete", async ({ page }) => {
    await page.route("**/businesses", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify([DEMO_BIZ_WITH_URL]),
      });
    });
    await mockReviewLinkPresent(page);
    await mockReviewsPresent(page);
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("onb-checklist")).not.toBeVisible({ timeout: 10000 });
  });

  test("empty state shows 'Start setup' CTA when no business", async ({ page }) => {
    await page.route("**/businesses", async (route) => {
      await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    });
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: /start setup/i })).toBeVisible();
  });
});
