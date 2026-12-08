import { defineConfig, devices } from "@playwright/test";

const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

const launchOptions = executablePath
  ? { executablePath, args: ["--no-sandbox"] }
  : { args: ["--no-sandbox"] };

// WebKit cannot be downloaded in the sandbox environment (no outbound access to
// playwright.azureedge.net). The webkit project is therefore CI-only: it is
// included in `projects` only when process.env.CI is set, so local runs skip it
// automatically. CI installs webkit via `npx playwright install webkit`.
const webkitProject = process.env.CI
  ? [
      {
        name: "webkit-iphone13",
        testMatch: /\/(business-form|review-page)\.spec\.ts/,
        use: {
          browserName: "webkit" as const,
          ...devices["iPhone 13"],
        },
      },
    ]
  : [];

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "off",
  },
  webServer: {
    // Use the standalone server so tests run against the same runtime as the
    // production deployment. The postbuild script copies .next/static into
    // .next/standalone/.next/static, which is required for static asset delivery.
    command: "npm run build && node .next/standalone/server.js",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium",
      use: {
        browserName: "chromium",
        ...devices["Desktop Chrome"],
        hasTouch: true,
        launchOptions,
      },
    },
    {
      name: "iPhone 13",
      use: {
        browserName: "chromium",
        ...devices["iPhone 13"],
        launchOptions,
      },
    },
    {
      name: "narrow-375",
      use: {
        browserName: "chromium",
        ...devices["iPhone SE"],
        viewport: { width: 375, height: 812 },
        launchOptions,
      },
    },
    {
      // 320 px is the minimum width origin's review-page overflow test targets
      name: "narrow-320",
      testMatch: /review-page\.spec\.ts/,
      use: {
        browserName: "chromium",
        ...devices["iPhone SE"],
        viewport: { width: 320, height: 720 },
        launchOptions,
      },
    },
    ...webkitProject,
  ],
});
