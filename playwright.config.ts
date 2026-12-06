import { defineConfig, devices } from "@playwright/test";
import { loadEnvConfig } from "@next/env";

// Same env files as the app (.env.local holds the local Supabase URL and key),
// so the signed-in specs can reach Supabase to check for it and clean up.
loadEnvConfig(process.cwd());

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

/**
 * End-to-end tests against a production build (Next recommends testing the
 * production server; dev can differ, see the Turbopack note in AGENTS.md).
 * Every test records a video into test-results/ (one folder per test), and the
 * HTML report (`npx playwright show-report`) plays them inline.
 */
export default defineConfig({
  outputDir: "./test-results",
  // The signed-in specs share one local account, so keep runs in one lane.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    video: { mode: "on", size: { width: 1280, height: 800 } },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Slow enough that the videos can be followed by eye; E2E_SLOWMO=0 for speed.
    launchOptions: { slowMo: Number(process.env.E2E_SLOWMO ?? 250) },
  },
  projects: [
    {
      name: "desktop",
      testDir: "./e2e",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      // `npm run demo:video`: one narrated video of the whole app, recorded by
      // the spec itself (page.screencast), so the per-test video is off.
      name: "walkthrough",
      testDir: "./walkthrough",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
        colorScheme: "light",
        video: "off",
        trace: "off",
        launchOptions: { slowMo: 0 },
        // A selector that never matches fails within seconds, not at the 15-minute test limit.
        actionTimeout: 20_000,
        navigationTimeout: 30_000,
      },
    },
  ],
  webServer: {
    // Build, then serve the production app. A server already on the port is
    // reused locally (handy while iterating: `npm run build && npx next start -p 3100`).
    command: `npx next build && npx next start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
