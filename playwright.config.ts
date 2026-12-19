import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    trace: "on-first-retry",
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } } : {}),
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
    ...(process.env.QA_BRANDED_BROWSERS === "true" ? [
      { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
      { name: "desktop-edge", use: { ...devices["Desktop Edge"], channel: "msedge" } },
    ] : []),
    {
      name: "mobile-android",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 800 } },
    },
    {
      name: "mobile-iphone",
      use: { ...devices["iPhone 14"], viewport: { width: 390, height: 844 } },
    },
  ],
});
