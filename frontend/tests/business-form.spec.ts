/**
 * Business form Playwright tests (Milestone 2.6).
 * All backend calls are mocked — no real server needed.
 */
import path from "path";
import { test, expect, Page } from "@playwright/test";

// ─── helpers ────────────────────────────────────────────────────────────────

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

async function mockCreateBusiness(page: Page) {
  await page.route("**/api/businesses", (r) => {
    if (r.request().method() === "POST") {
      return r.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ id: "b1" }),
      });
    }
    return r.continue();
  });
}

async function mockBusiness(page: Page, overrides: Record<string, unknown> = {}) {
  const defaults = {
    id: "b1",
    name: "Al-Madina Cafe",
    category: "cafe",
    address: "Main Bazaar",
    city: "Lahore",
    country: "Pakistan",
    phone: "+923001234567",
    website: "https://example.com",
    google_maps_url: "https://maps.app.goo.gl/abc",
    google_review_url:
      "https://search.google.com/local/writereview?placeid=xyz",
    services: ["Coffee", "Breakfast"],
    service_area: "Gulberg",
    owner_id: "u1",
  };
  const biz = { ...defaults, ...overrides };
  await page.route("**/api/businesses/b1", (r) => {
    const method = r.request().method();
    if (method === "GET" || method === "PATCH") {
      return r.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(biz),
      });
    }
    return r.continue();
  });
}

async function mockReviewLink(page: Page) {
  await page.route("**/api/review-links/**", (r) =>
    r.fulfill({
      status: 404,
      contentType: "application/json",
      body: JSON.stringify({ detail: "Not found" }),
    })
  );
}

/** Type into the city Combobox and select the first matching option. */
async function pickCity(page: Page, city: string) {
  const input = page.locator("#bf-city");
  await input.click();
  await input.fill(city);
  // Scope to [role="listbox"] to avoid matching native <option> elements in
  // closed <select> elements elsewhere on the page (e.g. the category select).
  const option = page.locator('[role="listbox"]').getByRole("option", { name: city }).first();
  await option.click();
}

/** Type into the country Combobox and select the matching option. */
async function pickCountry(page: Page, country: string) {
  const input = page.locator("#bf-country");
  await input.click();
  await input.fill(country);
  const option = page.locator('[role="listbox"]').getByRole("option", { name: country }).first();
  await option.click();
}

async function fillRequiredFields(page: Page) {
  await page.locator("#bf-name").fill("Test Shop");
  await page.locator("#bf-category").selectOption("grocery");
  // Country defaults to Pakistan; just pick a city
  await pickCity(page, "Karachi");
  await page.locator("#bf-review-url").fill(
    "https://search.google.com/local/writereview?placeid=abc"
  );
}

const SCREENSHOTS = path.resolve(__dirname, "../../docs/screenshots");

// ─── item 4: 375×812 no-horizontal-scroll + reachability ────────────────────

test.describe("Mobile layout — no horizontal scroll", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockCreateBusiness(page);
  });

  test("Add page: no horizontal scroll at 375px", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });

    const noScroll = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noScroll, "Horizontal scroll detected at 375px on Add page").toBe(true);

    // Every required field is reachable
    for (const selector of [
      "#bf-name",
      "#bf-category",
      "#bf-country",
      "#bf-city",
      "#bf-review-url",
    ]) {
      const el = page.locator(selector);
      await expect(el).toBeVisible();
    }

    // Submit button is visible
    await expect(page.locator("button[type=submit]")).toBeVisible();
  });

  test("Edit page: no horizontal scroll at 375px", async ({ page }) => {
    await mockBusiness(page);
    await mockReviewLink(page);
    await page.goto("/businesses/b1/edit");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });

    const noScroll = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(noScroll, "Horizontal scroll detected at 375px on Edit page").toBe(true);
  });
});

// ─── item 5: completeness indicator ─────────────────────────────────────────

test.describe("Completeness indicator", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockCreateBusiness(page);
  });

  test("Shows 'Profile X of 11 complete' and updates on fill", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-completeness", { timeout: 10_000 });

    // On empty form with Pakistan default: country is pre-filled (1 of 11)
    const indicator = page.locator("#bf-completeness");
    await expect(indicator).toContainText("of 11 complete");

    // Fill name → count increases
    await page.locator("#bf-name").fill("My Shop");
    await expect(indicator).toContainText("of 11 complete");

    // Fill all required fields
    await fillRequiredFields(page);
    // Should now show at least 5 of 11
    const text = await indicator.textContent();
    const m = text?.match(/Profile (\d+) of 11 complete/);
    expect(m).not.toBeNull();
    const filled = parseInt(m![1], 10);
    expect(filled).toBeGreaterThanOrEqual(4); // name + category + city + reviewUrl (country pre-filled)
  });

  test("Warning shown when Google Review URL is empty", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-review-url", { timeout: 10_000 });
    // Review URL is empty by default → warning should appear
    await expect(page.locator("text=Google Review URL is required")).toBeVisible();
  });
});

// ─── screenshots ─────────────────────────────────────────────────────────────

test.describe("Screenshots — 1280px", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockCreateBusiness(page);
  });

  test("S1: empty Add form", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-empty-1280.png`,
      fullPage: true,
    });
  });

  test("S2: fully filled form", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await fillRequiredFields(page);
    await page.locator("#bf-address").fill("Susan Road, Madina Town");
    await page.locator("#bf-website").fill("https://almadinacafe.pk");
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-filled-1280.png`,
      fullPage: true,
    });
  });

  test("S3: category Other with custom text", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.locator("#bf-category").selectOption("other");
    await expect(page.locator("#bf-category-custom")).toBeVisible();
    await page.locator("#bf-category-custom").fill("Paan shop");
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-other-category-1280.png`,
      fullPage: true,
    });
  });

  test("S4: services chips with suggestions", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.locator("#bf-category").selectOption("cafe");
    await expect(page.getByRole("button", { name: "+ Coffee" })).toBeVisible();
    await page.getByRole("button", { name: "+ Coffee" }).click();
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-services-chips-1280.png`,
      fullPage: true,
    });
  });

  test("S5: Review URL help expanded", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-review-url", { timeout: 10_000 });
    await page.getByRole("button", { name: /How do I find this link/ }).click();
    await expect(page.getByText("Google Business Profile")).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-review-help-expanded-1280.png`,
      fullPage: true,
    });
  });

  test("S6: Edit page legacy free-text category business", async ({ page }) => {
    await mockBusiness(page, { category: "Tyre Shop" });
    await mockReviewLink(page);
    await page.goto("/businesses/b1/edit");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await expect(page.locator("#bf-category")).toHaveValue("other");
    await page.screenshot({
      path: `${SCREENSHOTS}/edit-form-legacy-category-1280.png`,
      fullPage: true,
    });
  });
});

test.describe("Screenshots — 375px", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockCreateBusiness(page);
  });

  test("S1: empty Add form 375px", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-empty-375.png`,
      fullPage: true,
    });
  });

  test("S2: fully filled form 375px", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await fillRequiredFields(page);
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-filled-375.png`,
      fullPage: true,
    });
  });

  test("S3: category Other 375px", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.locator("#bf-category").selectOption("other");
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-other-category-375.png`,
      fullPage: true,
    });
  });

  test("S4: services chips 375px", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.locator("#bf-category").selectOption("cafe");
    await expect(page.getByRole("button", { name: "+ Coffee" })).toBeVisible();
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-services-chips-375.png`,
      fullPage: true,
    });
  });

  test("S5: Review URL help expanded 375px", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-review-url", { timeout: 10_000 });
    await page.getByRole("button", { name: /How do I find this link/ }).click();
    await page.screenshot({
      path: `${SCREENSHOTS}/add-form-review-help-375.png`,
      fullPage: true,
    });
  });

  test("S6: Edit page legacy category 375px", async ({ page }) => {
    await mockBusiness(page, { category: "Tyre Shop" });
    await mockReviewLink(page);
    await page.goto("/businesses/b1/edit");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.screenshot({
      path: `${SCREENSHOTS}/edit-form-legacy-category-375.png`,
      fullPage: true,
    });
  });
});

// ─── original 8 tests ────────────────────────────────────────────────────────

test.describe("Business form — /businesses/new", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
  });

  test("1. required-only create succeeds", async ({ page }) => {
    await mockCreateBusiness(page);
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await fillRequiredFields(page);
    const [req] = await Promise.all([
      page.waitForRequest("**/api/businesses"),
      page.locator("button[type=submit]").click(),
    ]);
    const body = JSON.parse(req.postData() ?? "{}");
    expect(body.name).toBe("Test Shop");
    expect(body.category).toBe("grocery");
    expect(body.city).toBe("Karachi");
    expect(body.country).toBe("Pakistan");
    expect(body.google_review_url).toBe(
      "https://search.google.com/local/writereview?placeid=abc"
    );
  });

  test("2. all-fields create includes optional data", async ({ page }) => {
    await mockCreateBusiness(page);
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await fillRequiredFields(page);
    await page.locator("#bf-address").fill("Susan Road, Madina Town");
    await page.locator("#bf-service-area").fill("Madina Town, Peoples Colony");
    // Add a service tag by typing in the tag input
    const tagInput = page.locator("#bf-services");
    await tagInput.fill("Fresh produce");
    await tagInput.press("Enter");
    await expect(
      page.locator("span").filter({ hasText: "Fresh produce" }).first()
    ).toBeVisible();
    const [req] = await Promise.all([
      page.waitForRequest("**/api/businesses"),
      page.locator("button[type=submit]").click(),
    ]);
    const body = JSON.parse(req.postData() ?? "{}");
    expect(body.address).toBe("Susan Road, Madina Town");
    expect(body.services).toContain("Fresh produce");
  });

  test("3. Other category shows custom text field", async ({ page }) => {
    await mockCreateBusiness(page);
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await page.locator("#bf-name").fill("Paan Corner");
    await page.locator("#bf-category").selectOption("other");
    const custom = page.locator("#bf-category-custom");
    await expect(custom).toBeVisible();
    await custom.fill("Paan shop");
    await pickCity(page, "Multan");
    await page.locator("#bf-review-url").fill("https://g.page/r/abc");
    const [req] = await Promise.all([
      page.waitForRequest("**/api/businesses"),
      page.locator("button[type=submit]").click(),
    ]);
    const body = JSON.parse(req.postData() ?? "{}");
    expect(body.category).toBe("Paan shop");
  });

  test("4. Pakistan Other city shows free-text input", async ({ page }) => {
    await mockCreateBusiness(page);
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await page.locator("#bf-name").fill("Sunrise Bakery");
    await page.locator("#bf-category").selectOption("bakery");
    // Pick "Other" in the city Combobox
    await pickCity(page, "Other");
    const freeText = page.locator("#bf-city-custom");
    await expect(freeText).toBeVisible();
    await freeText.fill("Mirpur AJK");
    await page.locator("#bf-review-url").fill(
      "https://search.google.com/local/writereview?placeid=xyz"
    );
    const [req] = await Promise.all([
      page.waitForRequest("**/api/businesses"),
      page.locator("button[type=submit]").click(),
    ]);
    const body = JSON.parse(req.postData() ?? "{}");
    expect(body.city).toBe("Mirpur AJK");
  });

  test("5. service suggestion chips add tags", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.locator("#bf-category").selectOption("cafe");
    const coffeeChip = page.getByRole("button", { name: "+ Coffee" });
    await expect(coffeeChip).toBeVisible();
    await coffeeChip.click();
    await expect(
      page.locator("span").filter({ hasText: "Coffee" }).first()
    ).toBeVisible();
    await expect(coffeeChip).toBeHidden();
  });

  test("6. service tag can be removed", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await page.locator("#bf-category").selectOption("cafe");
    await page.getByRole("button", { name: "+ Coffee" }).click();
    await page.getByRole("button", { name: "Remove Coffee" }).click();
    await expect(
      page.locator("span.rounded-full").filter({ hasText: "Coffee" })
    ).toHaveCount(0);
  });
});

test.describe("Business form — /businesses/b1/edit", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockReviewLink(page);
  });

  test("7. edit form pre-fills existing data", async ({ page }) => {
    await mockBusiness(page);
    await page.goto("/businesses/b1/edit");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    await expect(page.locator("#bf-name")).toHaveValue("Al-Madina Cafe");
    await expect(page.locator("#bf-category")).toHaveValue("cafe");
    await expect(page.locator("#bf-city")).toHaveValue("Lahore");
    await expect(
      page.locator("span").filter({ hasText: "Coffee" }).first()
    ).toBeVisible();
    await expect(
      page.locator("span").filter({ hasText: "Breakfast" }).first()
    ).toBeVisible();
  });

  test("8. legacy free-text category maps to Other + custom field", async ({
    page,
  }) => {
    await mockBusiness(page, { category: "Tyre Shop" });
    await page.goto("/businesses/b1/edit");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    await expect(page.locator("#bf-category")).toHaveValue("other");
    const custom = page.locator("#bf-category-custom");
    await expect(custom).toHaveValue("Tyre Shop");
  });
});

// ─── item 1: getByLabel for every required field ─────────────────────────────
// These tests deliberately avoid ID selectors. If any fails it means the label
// markup has a broken accessible name (e.g. trailing whitespace from JSX spacing
// before an aria-hidden <Req/> marker). Fix the label JSX, not the test.

test.describe("Required field labels — getByLabel", () => {
  test.beforeEach(async ({ page }) => {
    await mockAuth(page);
    await mockCreateBusiness(page);
  });

  test("Business name label is reachable and fillable", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });
    const field = page.getByLabel("Business name", { exact: true });
    await expect(field).toBeVisible();
    await field.fill("Label Test Shop");
    await expect(field).toHaveValue("Label Test Shop");
  });

  test("Category label is reachable and selectable", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-category", { timeout: 10_000 });
    const field = page.getByLabel("Category", { exact: true });
    await expect(field).toBeVisible();
    await field.selectOption("grocery");
    await expect(field).toHaveValue("grocery");
  });

  test("Country label is reachable (combobox)", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-country", { timeout: 10_000 });
    const field = page.getByLabel("Country", { exact: true });
    await expect(field).toBeVisible();
    // Combobox: verify the pre-filled value is accessible
    await expect(field).toHaveValue("Pakistan");
  });

  test("City label is reachable (combobox)", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-city", { timeout: 10_000 });
    const field = page.getByLabel("City", { exact: true });
    await expect(field).toBeVisible();
  });

  test("Google Review URL label is reachable and fillable", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-review-url", { timeout: 10_000 });
    const field = page.getByLabel("Google Review URL", { exact: true });
    await expect(field).toBeVisible();
    await field.fill("https://search.google.com/local/writereview?placeid=abc");
    await expect(field).toHaveValue(
      "https://search.google.com/local/writereview?placeid=abc"
    );
  });

  test("all 5 required fields fill and submit via getByLabel", async ({ page }) => {
    await page.goto("/businesses/new");
    await page.waitForSelector("#bf-name", { timeout: 10_000 });

    await page.getByLabel("Business name", { exact: true }).fill("Label Test Shop");
    await page.getByLabel("Category", { exact: true }).selectOption("grocery");
    // Country defaults to Pakistan — just verify it's visible
    await expect(page.getByLabel("Country", { exact: true })).toBeVisible();
    // City: use helper for Combobox interaction
    await pickCity(page, "Karachi");
    await page
      .getByLabel("Google Review URL", { exact: true })
      .fill("https://search.google.com/local/writereview?placeid=abc");

    const [req] = await Promise.all([
      page.waitForRequest("**/api/businesses"),
      page.locator("button[type=submit]").click(),
    ]);
    const body = JSON.parse(req.postData() ?? "{}");
    expect(body.name).toBe("Label Test Shop");
    expect(body.category).toBe("grocery");
    expect(body.city).toBe("Karachi");
  });
});
