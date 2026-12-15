import { defineConfig, devices } from "@playwright/test";

const url = "http://localhost:3000";

export default defineConfig({
  testDir: "./apps/web/playwright",
  testMatch: "consent-private-smoke.e2e.ts",
  timeout: 150_000,
  expect: { timeout: 20_000 },
  workers: 1,
  reporter: "line",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: url,
    locale: "en-US",
    timezoneId: "Europe/London",
    storageState: {
      cookies: [{
        name: "calcom-timezone-dialog", value: "1", domain: "localhost", path: "/",
        expires: -1, httpOnly: false, secure: false, sameSite: "Lax",
      }],
      origins: [],
    },
  },
  webServer: {
    command: "yarn workspace @calcom/web copy-app-store-static && yarn workspace @calcom/web exec next dev --webpack -p 3000 --hostname 127.0.0.1",
    url: url + "/auth/login",
    timeout: 240_000,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "pipe",
  },
});
