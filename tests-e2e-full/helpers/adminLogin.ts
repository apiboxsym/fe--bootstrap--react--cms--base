import type { APIRequestContext, Page } from '@playwright/test'
import { ADMIN_EMAIL, ADMIN_PASSWORD, BACKEND_BASE_URL } from '../constants'

/**
 * Logs in for real against the isolated `test`-env backend and returns the
 * JWT. Unlike `tests-e2e/helpers/adminAuth.ts` (which fakes auth entirely),
 * this track exercises real write round-trips, so every spec/file must call
 * this itself rather than share one token across the whole run — the JWT
 * defaults to Lexik's ~1hr TTL (no `token_ttl` override in the backend's
 * `lexik_jwt_authentication.yaml`), which is comfortably longer than any
 * single spec file but not guaranteed to outlive the full suite.
 */
export async function loginAsAdmin(request: APIRequestContext): Promise<string> {
  const response = await request.post(`${BACKEND_BASE_URL}/admin/login`, {
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  })

  if (!response.ok()) {
    throw new Error(`Admin login failed: ${response.status()} ${await response.text()}`)
  }

  const body = (await response.json()) as Record<string, unknown>
  const token = (body.token ?? body.access_token ?? body.jwt) as string | undefined

  if (!token) {
    throw new Error('Admin login succeeded but no token was found in the response.')
  }

  return token
}

/** Seeds the browser's `localStorage` with a real admin session before navigation. */
export async function primeAdminSession(page: Page, token: string): Promise<void> {
  await page.addInitScript((sessionToken) => {
    window.localStorage.setItem(
      'cms-admin-session',
      JSON.stringify({ token: sessionToken, mode: 'bearer' }),
    )
  }, token)
}

/** Convenience: logs in for real and primes the page session in one call. */
export async function loginAndPrimeAdminSession(page: Page, request: APIRequestContext): Promise<string> {
  const token = await loginAsAdmin(request)
  await primeAdminSession(page, token)
  return token
}
