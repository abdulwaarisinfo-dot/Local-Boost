/**
 * CSS delivery and Tailwind styling tests for /register and /login.
 *
 * These tests run against the production standalone server (see playwright.config.ts
 * webServer command). They catch two classes of regression:
 *   1. CSS asset delivery failures — /_next/static/css/*.css returns non-200.
 *   2. Tailwind compilation failures — utility classes missing from the CSS bundle.
 *
 * bg-gray-50 = #f9fafb = rgb(249, 250, 251)
 * rounded-xl = border-radius: 0.75rem = 12px
 * bg-blue-600 = #2563eb = rgb(37, 99, 235)
 */
import { test, expect, Page } from "@playwright/test";

async function getCssLinks(page: Page): Promise<string[]> {
  return page.$$eval('link[rel="stylesheet"]', (links) =>
    links.map((l) => (l as HTMLLinkElement).href)
  );
}

test.describe("/register — CSS delivery and Tailwind styling", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/register");
  });

  test("CSS assets load with HTTP 200 and correct content-type", async ({
    page,
  }) => {
    const cssLinks = await getCssLinks(page);
    expect(cssLinks.length).toBeGreaterThan(0);
    for (const href of cssLinks) {
      const response = await page.request.get(href);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("text/css");
    }
  });

  test("outer wrapper has bg-gray-50 background (not plain white)", async ({
    page,
  }) => {
    const outerDiv = page.locator("div.min-h-screen").first();
    const bgColor = await outerDiv.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    );
    // bg-gray-50 = rgb(249, 250, 251); plain white = rgb(255, 255, 255)
    expect(bgColor).not.toBe("rgb(255, 255, 255)");
    expect(bgColor).toBe("rgb(249, 250, 251)");
  });

  test("form card has rounded corners (rounded-xl)", async ({ page }) => {
    const card = page.locator("div.rounded-xl").first();
    const borderRadius = await card.evaluate(
      (el) => window.getComputedStyle(el).borderRadius
    );
    // rounded-xl = 0.75rem = 12px
    expect(borderRadius).toBe("12px");
  });

  test("submit button has blue background (bg-blue-600)", async ({ page }) => {
    const button = page.locator("button[type=submit]");
    const bgColor = await button.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    );
    // bg-blue-600 = rgb(37, 99, 235)
    expect(bgColor).toBe("rgb(37, 99, 235)");
  });

  test("email input has visible border styling", async ({ page }) => {
    const input = page.locator("input[type=email]");
    const style = await input.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return {
        borderColor: cs.borderColor,
        borderStyle: cs.borderStyle,
        borderWidth: cs.borderWidth,
      };
    });
    // border border-gray-300 → border-color: rgb(209, 213, 219), width: 1px
    expect(style.borderStyle).toBe("solid");
    expect(style.borderWidth).toBe("1px");
    expect(style.borderColor).toBe("rgb(209, 213, 219)");
  });

  test("no critical browser console errors on page load", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    await page.reload();
    // Filter out non-critical browser noise (favicon 404, etc.)
    const critical = consoleErrors.filter(
      (e) =>
        !e.toLowerCase().includes("favicon") &&
        !e.toLowerCase().includes("failed to load resource")
    );
    expect(critical).toHaveLength(0);
  });
});

test.describe("/login — CSS delivery and Tailwind styling", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
  });

  test("outer wrapper has bg-gray-50 background (not plain white)", async ({
    page,
  }) => {
    const outerDiv = page.locator("div.min-h-screen").first();
    const bgColor = await outerDiv.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    );
    expect(bgColor).toBe("rgb(249, 250, 251)");
  });

  test("form card has rounded corners (rounded-xl)", async ({ page }) => {
    const card = page.locator("div.rounded-xl").first();
    const borderRadius = await card.evaluate(
      (el) => window.getComputedStyle(el).borderRadius
    );
    expect(borderRadius).toBe("12px");
  });

  test("submit button has blue background (bg-blue-600)", async ({ page }) => {
    const button = page.locator("button[type=submit]");
    const bgColor = await button.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    );
    expect(bgColor).toBe("rgb(37, 99, 235)");
  });
});
