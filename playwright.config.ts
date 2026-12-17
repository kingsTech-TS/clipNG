import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against a running frontend (E2E_BASE_URL, default the dev server) and a running
 * clipNG API (NEXT_PUBLIC_API_URL). Start both first: `npm run dev` and the backend's uvicorn.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
