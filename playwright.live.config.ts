import { defineConfig, devices } from "@playwright/test";

// Live end-to-end tests: the web app against a real local API, database,
// mail catcher and S3 (see e2e/live/README.md). Nothing here is mocked.
export default defineConfig({
  testDir: "./e2e/live",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  outputDir: "test-results/live",
  use: {
    baseURL: process.env.E2E_WEB_URL ?? "http://localhost:5173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-web", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
});
