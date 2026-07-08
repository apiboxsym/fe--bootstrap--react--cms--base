import type { Page } from '@playwright/test'

/**
 * Bypasses the admin login flow — no real admin JWT is available in this
 * environment. Fakes `GET /admin/me` (session check) and strips the
 * `Authorization` header from outgoing `/api/**` requests so they hit the
 * backend anonymously instead of failing auth with a fake token. This means
 * only **read** endpoints (public on this backend) actually succeed for
 * real; a test that needs to assert on a write (`POST`/`PATCH`/`DELETE`)
 * must add its own `page.route` to intercept and fulfill that request
 * itself — see `tests-e2e/admin-json-editor.spec.ts` for an example.
 */
export async function mockAdminAuth(page: Page): Promise<void> {
  await page.route('**/admin/me', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ id: 'e2e-fake-admin', email: 'e2e@example.com' }),
    })
  })

  await page.route('**/api/**', async (route) => {
    const headers = { ...route.request().headers() }
    delete headers['authorization']
    await route.continue({ headers })
  })

  await page.addInitScript(() => {
    window.localStorage.setItem(
      'cms-admin-session',
      JSON.stringify({ token: 'e2e-fake-token', mode: 'bearer' }),
    )
  })
}
