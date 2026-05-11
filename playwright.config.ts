import { defineConfig, devices } from '@playwright/test'

// Playwright config — Wave 6 e2e smoke suite.
//
// The dev expectation is that the docker compose stack
// (db + backend + frontend) is already up before invoking `npx playwright test`.
// We deliberately do NOT spawn `webServer` here because the frontend container
// is the production-shaped nginx serve, and shared state across the suite is
// fine — every spec uses uniqueEmail() to avoid collisions.
//
// Chromium-only on the first wave. Adding Firefox / WebKit projects is a one-
// line append once the suite is green on Chromium and we want broader coverage.
export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts$/,
  // Specs do real network + db work; one process at a time is the safest first
  // wave while we shake out flakiness around DnD timing.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
  ],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})
