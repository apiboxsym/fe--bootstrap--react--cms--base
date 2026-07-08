import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, devices } from '@playwright/test'
import { ADMIN_BASE_URL, ADMIN_PORT, BACKEND_BASE_URL, BACKEND_PORT, PUBLIC_BASE_URL, PUBLIC_PORT } from './tests-e2e-full/constants'

const rootDir = fileURLToPath(new URL('.', import.meta.url))
const backendRepoDir = path.resolve(rootDir, '../apiboxsym--be-monolit-cms')

/**
 * "Full" write-path E2E track — separate from the `tests-e2e/` dev-pointed
 * smoke suite (see `playwright.config.ts`). This one owns its own isolated
 * backend: `APP_ENV=test` against the `apiboxsym_test` DB (never `dev`),
 * reset from scratch by `globalSetup.ts` before every run, with real admin
 * login (no fake-JWT bypass) so tests can assert on actual write round-trips
 * (`ArticleStateProcessor`/`ArticleHierarchyRecalculator` included).
 *
 * Runs serially (`workers: 1`) rather than `fullyParallel` — tests share one
 * mutable DB and, unlike the smoke suite, actually write to it; correctness
 * here matters more than wall-clock time (per backend's own recommendation
 * in `tasks/answeres.md`).
 */
export default defineConfig({
  testDir: './tests-e2e-full',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: 'list',
  globalSetup: './tests-e2e-full/globalSetup.ts',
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
      // `-d variables_order=EGPCS` is required: PHP's built-in server does not
      // otherwise expose the shell's `APP_ENV` in `$_SERVER`/`$_ENV` per request
      // (only `getenv()` sees it), which makes Symfony's Dotenv silently fall
      // back to `.env`'s default `APP_ENV=dev` — loading `.env.local` (dev
      // secrets) instead of `.env.test`, so `admin@example.com`/`admin` would
      // fail to authenticate against the wrong `AdminUserProvider` config.
      command: `APP_ENV=test php -d variables_order=EGPCS -S 127.0.0.1:${BACKEND_PORT} -t public public/index.php`,
      url: `${BACKEND_BASE_URL}/api/docs.jsonld`,
      cwd: backendRepoDir,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npm run dev:public -- --port ${PUBLIC_PORT}`,
      url: PUBLIC_BASE_URL,
      env: { VITE_BACKEND_PORT: String(BACKEND_PORT) },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npm run dev:admin -- --port ${ADMIN_PORT}`,
      url: ADMIN_BASE_URL,
      env: { VITE_BACKEND_PORT: String(BACKEND_PORT) },
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
})
