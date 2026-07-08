import { test, expect } from '@playwright/test'
import { ADMIN_BASE_URL, SEED_SLUGS } from './constants'
import { mockAdminAuth } from './helpers/adminAuth'
import { findArticleBySlug } from './helpers/seedData'

test.beforeEach(async ({ page }) => {
  await mockAdminAuth(page)
})

test('creating a page under the "news" section pre-selects the "News" skin', async ({ page, request }) => {
  const news = await findArticleBySlug(request, SEED_SLUGS.newsSection)
  test.skip(!news, `Seed article "${SEED_SLUGS.newsSection}" not found on the backend`)

  await page.goto(
    `${ADMIN_BASE_URL}/admin.html#/articles/new?type=page&parentId=${news!.id}`,
    { waitUntil: 'networkidle' },
  )

  await expect(page.locator('.form-label:has-text("Skin") + div .fw-semibold')).toHaveText('News')
  await expect(page.locator('h2.h3')).toContainText('news')
})

test('creating a page under "main-section" (no skin config match) falls back to "Default"', async ({
  page,
  request,
}) => {
  const mainSection = await findArticleBySlug(request, SEED_SLUGS.mainSection)
  test.skip(!mainSection, `Seed article "${SEED_SLUGS.mainSection}" not found on the backend`)

  await page.goto(
    `${ADMIN_BASE_URL}/admin.html#/articles/new?type=page&parentId=${mainSection!.id}`,
    { waitUntil: 'networkidle' },
  )

  await expect(page.locator('.form-label:has-text("Skin") + div .fw-semibold')).toHaveText('Default')
})
