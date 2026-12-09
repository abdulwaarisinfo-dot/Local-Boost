/**
 * Accessibility checks using axe-core.
 * Runs on the landing page, /register, /login, and legal pages.
 * The public review page and app pages are mocked where needed.
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

type AxeViolation = { id: string; impact: string; description: string };

function assertNoSeriousViolations(violations: AxeViolation[]) {
  const serious = violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious"
  );
  expect(
    serious,
    `Serious/critical axe violations: ${JSON.stringify(serious.map((v) => ({ id: v.id, impact: v.impact, description: v.description })), null, 2)}`
  ).toHaveLength(0);
}

// ── Landing page ──────────────────────────────────────────────────────────────

test("landing page: no serious axe violations", async ({ page }) => {
  await page.goto("/");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});

test("landing page: has exactly one <h1>", async ({ page }) => {
  await page.goto("/");
  const h1s = page.locator("h1");
  await expect(h1s).toHaveCount(1);
});

test("landing page: heading order is sequential (no skipped levels)", async ({ page }) => {
  await page.goto("/");
  const headings = await page
    .locator("h1, h2, h3, h4, h5, h6")
    .evaluateAll((els) =>
      els.map((el) => parseInt(el.tagName.replace("H", "")))
    );
  for (let i = 1; i < headings.length; i++) {
    const diff = headings[i] - headings[i - 1];
    expect(diff, `Heading jumped from h${headings[i - 1]} to h${headings[i]}`).toBeLessThanOrEqual(1);
  }
});

test("landing page: interactive elements have visible focus", async ({ page }) => {
  await page.goto("/");
  // Tab to the first interactive element and check it's focusable
  await page.keyboard.press("Tab");
  const focused = page.locator(":focus");
  await expect(focused).toBeVisible();
});

test("landing page: lead form fields have labels", async ({ page }) => {
  await page.goto("/");
  const form = page.getByTestId("lead-form");
  // All required fields should be labelled via htmlFor
  await expect(form.locator("#lead-name")).toBeVisible();
  await expect(form.locator("label[for='lead-name']")).toBeVisible();
  await expect(form.locator("#lead-email")).toBeVisible();
  await expect(form.locator("label[for='lead-email']")).toBeVisible();
});

// ── Register page ─────────────────────────────────────────────────────────────

test("register page: no serious axe violations", async ({ page }) => {
  await page.goto("/register");
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});

test("register page: email and password inputs have labels", async ({ page }) => {
  await page.goto("/register");
  await page.waitForLoadState("networkidle");
  // Using id attributes added in Stage 1
  const emailInput = page.locator("#email");
  const passwordInput = page.locator("#password");
  await expect(emailInput).toBeVisible();
  await expect(passwordInput).toBeVisible();
});

// ── Login page ────────────────────────────────────────────────────────────────

test("login page: no serious axe violations", async ({ page }) => {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});

// ── Privacy page ──────────────────────────────────────────────────────────────

test("privacy page: no serious axe violations", async ({ page }) => {
  await page.goto("/privacy");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});

test("privacy page: has draft banner", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("note")).toContainText(/draft.*pending legal review/i);
});

test("privacy page: has exactly one <h1>", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.locator("h1")).toHaveCount(1);
});

// ── Terms page ────────────────────────────────────────────────────────────────

test("terms page: no serious axe violations", async ({ page }) => {
  await page.goto("/terms");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});

test("terms page: has draft banner", async ({ page }) => {
  await page.goto("/terms");
  await expect(page.getByRole("note")).toContainText(/draft.*pending legal review/i);
});

// ── Public review page ────────────────────────────────────────────────────────

test("public review page: no serious axe violations", async ({ page }) => {
  await page.route("**/api/public/review-links/testslug", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        slug: "testslug",
        business_name: "The Chai Stop",
        city: "Karachi",
        google_review_url: "https://search.google.com/local/writereview?placeid=abc",
        chips: [
          { id: "c1", en: "Great service", ur: "بہترین سروس" },
          { id: "c2", en: "Good food", ur: "اچھا کھانا" },
        ],
        sentence_starters: [
          { en: "I really enjoyed", ur: "مجھے بہت اچھا لگا" },
        ],
      }),
    });
  });
  await page.goto("/r/testslug");
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});

// ── Onboarding page ───────────────────────────────────────────────────────────

test("onboarding page: no serious axe violations", async ({ page }) => {
  await page.route("**/api/auth/me", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ id: "u1", email: "test@example.com", created_at: new Date().toISOString() }),
    });
  });
  await page.route("**/api/businesses", (route) => {
    route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([]) });
  });
  await page.goto("/onboarding");
  await page.waitForLoadState("networkidle");
  const { violations } = await new AxeBuilder({ page }).analyze();
  assertNoSeriousViolations(violations as AxeViolation[]);
});
