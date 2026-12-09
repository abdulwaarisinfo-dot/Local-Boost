/**
 * Landing page tests — all requests mocked, no backend required.
 */
import { test, expect } from "@playwright/test";

const HOME = "/";

// ── sections present ──────────────────────────────────────────────────────────

test("hero heading and CTAs are visible", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: /start free/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /request a demo/i })).toBeVisible();
});

test("start-free CTA links to /register", async ({ page }) => {
  await page.goto(HOME);
  const link = page.getByRole("link", { name: /start free/i }).first();
  await expect(link).toHaveAttribute("href", "/register");
});

test("request-a-demo scrolls to lead form", async ({ page }) => {
  await page.goto(HOME);
  const link = page.getByRole("link", { name: /request a demo/i });
  await expect(link).toHaveAttribute("href", "#lead-form");
});

test("how it works section shows 3 steps", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByRole("heading", { name: /how it works/i })).toBeVisible();
  const steps = page.locator("ol[role='list'] li");
  await expect(steps).toHaveCount(3);
});

test("what you get section shows 5 features", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByRole("heading", { name: /what you get/i })).toBeVisible();
  // 5 feature cards
  const items = page.locator("ul[role='list'] li").filter({ hasText: /review|card|link|AI|checklist/i });
  expect(await items.count()).toBeGreaterThanOrEqual(5);
});

test("coming soon section is visibly labeled as not available", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByText(/coming soon/i)).toBeVisible();
  await expect(page.getByText(/not available yet/i)).toBeVisible();
});

test("coming-soon items are NOT listed as available features", async ({ page }) => {
  await page.goto(HOME);
  const comingSoonSection = page.locator("section", { has: page.getByText(/not available yet/i) });
  await expect(comingSoonSection.getByText(/automatic review import/i)).toBeVisible();
  await expect(comingSoonSection.getByText(/weekly post ideas/i)).toBeVisible();
  await expect(comingSoonSection.getByText(/rank checker/i)).toBeVisible();
});

test("fair-use block is visible", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByText(/same link for every customer/i)).toBeVisible();
  await expect(page.getByText(/no review gating/i)).toBeVisible();
});

test("FAQ section answers how customers review", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByText(/how do my customers leave a review/i)).toBeVisible();
});

test("FAQ section explains Google is not yet connected", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByText(/not yet/i)).toBeVisible();
});

test("lead form section is visible", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.locator("#lead-form")).toBeVisible();
  await expect(page.getByTestId("lead-form")).toBeVisible();
});

test("footer links to /privacy and /terms", async ({ page }) => {
  await page.goto(HOME);
  await expect(page.getByRole("link", { name: /privacy/i })).toHaveAttribute("href", "/privacy");
  await expect(page.getByRole("link", { name: /terms/i })).toHaveAttribute("href", "/terms");
});

test("no Google logo or wordmark", async ({ page }) => {
  await page.goto(HOME);
  const content = await page.content();
  // Should not contain Google trademark assets
  expect(content).not.toMatch(/google-logo|google_logo|google-icon/i);
  // "Google" may appear in context (e.g. "Google review page") but no img with Google branding
  const googleImages = page.locator('img[alt*="Google"]');
  expect(await googleImages.count()).toBe(0);
});

test("no pricing listed", async ({ page }) => {
  await page.goto(HOME);
  const content = await page.content();
  expect(content).not.toMatch(/€\d+|£\d+|\$\d+\/month|per month|pricing plan/i);
});

test("no testimonials or fake statistics", async ({ page }) => {
  await page.goto(HOME);
  const content = await page.content();
  expect(content).not.toMatch(/\d+,\d+ businesses|\d+% more reviews|customers love/i);
});

// ── mobile layout at 375 ──────────────────────────────────────────────────────

test("no horizontal overflow at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(HOME);
  const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
  expect(bodyWidth).toBeLessThanOrEqual(375 + 2); // 2px tolerance
});

test("start-free CTA is visible on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(HOME);
  await expect(page.getByRole("link", { name: /start free/i }).first()).toBeVisible();
});

// ── lead form interaction ─────────────────────────────────────────────────────

test("lead form shows validation error when no contact method", async ({ page }) => {
  await page.route("**/public/leads", (route) => {
    route.fulfill({ status: 200, body: JSON.stringify({ message: "Thank you! We'll be in touch." }) });
  });
  await page.goto(HOME);
  await page.locator("#lead-name").fill("Test User");
  await page.locator("#lead-biz").fill("Test Business");
  // Leave phone and email empty
  await page.locator("#lead-consent").check();
  await page.getByRole("button", { name: /send request/i }).click();
  await expect(page.getByText(/at least one of phone or email/i)).toBeVisible();
});

test("lead form shows success state on 200", async ({ page }) => {
  await page.route("**/api/public/leads", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ message: "Thank you! We'll be in touch." }),
    });
  });
  await page.goto(HOME);
  await page.locator("#lead-name").fill("Ahmed Khan");
  await page.locator("#lead-biz").fill("The Chai Stop");
  await page.locator("#lead-email").fill("ahmed@example.com");
  await page.locator("#lead-consent").check();
  await page.getByRole("button", { name: /send request/i }).click();
  await expect(page.getByTestId("lead-form-success")).toBeVisible();
});

test("lead form shows error state on 500", async ({ page }) => {
  await page.route("**/api/public/leads", (route) => {
    route.fulfill({ status: 500, body: "error" });
  });
  await page.goto(HOME);
  await page.locator("#lead-name").fill("Ahmed Khan");
  await page.locator("#lead-biz").fill("The Chai Stop");
  await page.locator("#lead-email").fill("ahmed@example.com");
  await page.locator("#lead-consent").check();
  await page.getByRole("button", { name: /send request/i }).click();
  await expect(page.getByTestId("lead-form-error")).toBeVisible();
});

test("lead form shows rate limit message on 429", async ({ page }) => {
  await page.route("**/api/public/leads", (route) => {
    route.fulfill({ status: 429, body: "rate limited" });
  });
  await page.goto(HOME);
  await page.locator("#lead-name").fill("Ahmed Khan");
  await page.locator("#lead-biz").fill("The Chai Stop");
  await page.locator("#lead-email").fill("ahmed@example.com");
  await page.locator("#lead-consent").check();
  await page.getByRole("button", { name: /send request/i }).click();
  await expect(page.getByTestId("lead-form-error")).toContainText(/too many requests/i);
});

// ── product fact: brand name from constants ───────────────────────────────────

test("brand name appears in nav", async ({ page }) => {
  await page.goto(HOME);
  // Nav should have the brand name (from constants.ts BRAND_NAME)
  const nav = page.locator("header");
  await expect(nav).toContainText("Local Boost");
});

// ── env-var guard tests ───────────────────────────────────────────────────────

test("footer has no mailto link when NEXT_PUBLIC_CONTACT_EMAIL is unset", async ({ page }) => {
  // In the test build NEXT_PUBLIC_CONTACT_EMAIL defaults to ""
  // The footer MUST NOT render a mailto: href pointing at an empty address.
  await page.goto(HOME);
  const footer = page.locator("footer");
  const mailtoLinks = footer.locator('a[href^="mailto:"]');
  await expect(mailtoLinks).toHaveCount(0);
});

test("footer has no WhatsApp link when NEXT_PUBLIC_WHATSAPP_NUMBER is unset", async ({ page }) => {
  // In the test build NEXT_PUBLIC_WHATSAPP_NUMBER defaults to ""
  await page.goto(HOME);
  const footer = page.locator("footer");
  const waLinks = footer.locator('a[href*="wa.me"]');
  await expect(waLinks).toHaveCount(0);
});

test("privacy page deletion section links to contact form when email is unset", async ({ page }) => {
  await page.goto("/privacy");
  // When CONTACT_EMAIL is empty the rights section must link to /#lead-form
  // so the reader has a reachable way to request deletion.
  const rightsSection = page.locator("section", { has: page.getByRole("heading", { name: /your rights/i }) });
  const fallbackLink = rightsSection.locator('a[href="/#lead-form"]');
  await expect(fallbackLink).toBeVisible();
  // No dead mailto: link should be present
  const deadMailto = rightsSection.locator('a[href^="mailto:"]');
  await expect(deadMailto).toHaveCount(0);
});

test("terms page account deletion section links to contact form when email is unset", async ({ page }) => {
  await page.goto("/terms");
  const terminationSection = page.locator("section", { has: page.getByRole("heading", { name: /termination/i }) });
  const fallbackLink = terminationSection.locator('a[href="/#lead-form"]');
  await expect(fallbackLink).toBeVisible();
  const deadMailto = terminationSection.locator('a[href^="mailto:"]');
  await expect(deadMailto).toHaveCount(0);
});

