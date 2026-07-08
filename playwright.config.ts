import { defineConfig, devices } from '@playwright/test'

const PUBLIC_PORT = 5173
const ADMIN_PORT = 5174

/**
 * E2E smoke tests against real dev servers. Requires the backend
 * (`http://127.0.0.1:8000`, see `docs/ai/REQUIREMENTS.md`) already running
 * separately — Playwright only starts the two frontend dev servers, not the
 * backend. Admin tests never hold a real JWT (none is available in this
 * environment) — they bypass login via `tests-e2e/helpers/adminAuth.ts`
 * (fake token + stripped `Authorization` header on outgoing API requests),
 * so reads hit the real anonymous-readable backend and writes are mocked
 * per-test where the payload itself needs asserting on.
 */
export default defineConfig({
  testDir: './tests-e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run dev:public',
      url: `http://localhost:${PUBLIC_PORT}`,
      reuseExistingServer: true,
      timeout: 30_000,
    },
    {
      command: `npm run dev:admin -- --port ${ADMIN_PORT}`,
      url: `http://localhost:${ADMIN_PORT}`,
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],
})
