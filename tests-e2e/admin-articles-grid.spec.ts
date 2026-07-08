import { test, expect } from '@playwright/test'
import { ADMIN_BASE_URL, SEED_SLUGS } from './constants'
import { mockAdminAuth } from './helpers/adminAuth'
import { findArticleBySlug } from './helpers/seedData'

test.beforeEach(async ({ page }) => {
  await mockAdminAuth(page)
})

test('grid has no Position column and shows status as a name, not a number', async ({ page }) => {
  await page.goto(ADMIN_BASE_URL + '/admin.html#/articles', { waitUntil: 'networkidle' })

  const headers = await page.locator('thead th').allInnerTexts()
  expect(headers.some((h) => h.trim() === 'Position')).toBe(false)

  const firstRow = page.locator('tbody tr').first()
  await expect(firstRow).toBeVisible()
  const statusCell = firstRow.locator('td').nth(4)
  await expect(statusCell).not.toHaveText(/^\d+$/)
})

test('Published date-range filter narrows the grid', async ({ page, request }) => {
  const news = await findArticleBySlug(request, SEED_SLUGS.newsSection)
  test.skip(!news, `Seed article "${SEED_SLUGS.newsSection}" not found on the backend`)

  await page.goto(ADMIN_BASE_URL + '/admin.html#/articles', { waitUntil: 'networkidle' })

  const rowCountBefore = await page.locator('tbody tr').count()

  // Far-future "from" date excludes every real seed article. Wait for the
  // specific refetch this triggers — `waitForLoadState('networkidle')` can
  // resolve before React's debounced state update even starts the request.
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().includes('publishedAt%5Bafter%5D')),
    page.locator('#article-published-after').fill('2099-01-01'),
  ])
  expect(response.ok()).toBe(true)

  await expect(page.locator('text=No root sections matched the current filters.')).toBeVisible()
  const rowCountAfter = await page.locator('tbody tr').count()
  expect(rowCountAfter).toBeLessThan(rowCountBefore)
})

test('bulk Actions modal opens and delete confirmation uses a Bootstrap modal, not a native dialog', async ({
  page,
}) => {
  let nativeDialogFired = false
  page.on('dialog', async (dialog) => {
    nativeDialogFired = true
    await dialog.dismiss()
  })

  await page.goto(ADMIN_BASE_URL + '/admin.html#/articles', { waitUntil: 'networkidle' })

  const checkbox = page.locator('tbody input[type=checkbox]').first()
  await expect(checkbox).toBeVisible()
  await checkbox.check()

  await page.locator('button:has-text("Actions")').click()
  await expect(page.locator('.admin-feedback-modal__header:has-text("Actions")')).toBeVisible()

  await page.locator('button:has-text("Delete selected")').click()
  await expect(page.locator('.admin-feedback-modal__header.is-error')).toBeVisible()

  await page.locator('.admin-feedback-modal button:has-text("Cancel")').click()
  await expect(page.locator('.admin-feedback-modal')).toHaveCount(0)

  expect(nativeDialogFired).toBe(false)
})
