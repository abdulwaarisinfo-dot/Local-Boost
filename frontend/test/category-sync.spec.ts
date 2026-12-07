/**
 * Sync test: fails when the keys in serviceSuggestions.ts diverge from the
 * keys in categories.ts. Add or remove a category on either side without
 * updating the other and this test breaks.
 *
 * Run without a browser — Playwright executes it as a plain Node test.
 */
import { test, expect } from "@playwright/test";
import { CATEGORIES } from "../lib/categories";
import { SUGGESTION_KEYS } from "../lib/serviceSuggestions";

test("service suggestion keys match category keys exactly", () => {
  const categoryKeys = CATEGORIES.map((c) => c.key).sort();
  const suggestionKeys = [...SUGGESTION_KEYS].sort();
  expect(
    suggestionKeys,
    "serviceSuggestions.ts SUGGESTIONS keys must match categories.ts CATEGORIES keys.\n" +
      `Missing from suggestions: ${categoryKeys.filter((k) => !suggestionKeys.includes(k))}\n` +
      `Extra in suggestions: ${suggestionKeys.filter((k) => !categoryKeys.includes(k))}`
  ).toEqual(categoryKeys);
});
