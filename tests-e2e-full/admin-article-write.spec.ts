import { test, expect } from '@playwright/test'
import { ADMIN_BASE_URL } from './constants'
import { loginAndPrimeAdminSession } from './helpers/adminLogin'

/**
 * Exercises a real write round-trip through the admin UI against the
 * isolated `test`-env backend: real login, real `POST /api/articles`
 * (via `ArticleStateProcessor` — slug auto-generated from title, not
 * asserted-around like the fake-JWT smoke suite has to).
 */
test('creating a root section via the UI persists it and lands back on the grid', async ({ page, request }) => {
  await loginAndPrimeAdminSession(page, request)

  const title = `E2E Write Section ${Date.now()}`

  await page.goto(`${ADMIN_BASE_URL}/admin.html#/articles/new?type=section`, {
    waitUntil: 'networkidle',
  })

  await page.getByLabel('Title', { exact: true }).fill(title)

  await Promise.all([
    page.waitForResponse((res) => res.url().includes('/api/articles') && res.request().method() === 'POST'),
    page.locator('button[type=submit]:has-text("Save")').click(),
  ])

  await expect(page).toHaveURL(/#\/articles/)
  await expect(page.locator('text=Record saved successfully')).toBeVisible()
  await expect(page.locator('tbody')).toContainText(title)
})
