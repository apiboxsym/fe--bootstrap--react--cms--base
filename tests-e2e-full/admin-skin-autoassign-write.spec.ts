import { test, expect, type APIRequestContext } from '@playwright/test'
import { ADMIN_BASE_URL, BACKEND_BASE_URL } from './constants'
import { loginAndPrimeAdminSession, loginAsAdmin } from './helpers/adminLogin'

/**
 * This is the test the whole `tests-e2e-full` track exists for: the smoke
 * suite's skin auto-assign spec (`tests-e2e/admin-article-skin-autoassign.spec.ts`)
 * relies on a hand-seeded `parentChain` because Alice fixtures bypass
 * `ArticleHierarchyRecalculator` entirely. Here the section is created
 * through the real `POST /api/articles` API, so `parentChain` is computed
 * by the backend exactly as it would be in production — this is the case
 * the backend's own recommendations doc flagged as unverifiable any other
 * way (see `tasks/frontend-recommendations-test-environment.md`).
 */

async function createRootSection(request: APIRequestContext, token: string, title: string, slug: string) {
  const response = await request.post(`${BACKEND_BASE_URL}/api/articles`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/ld+json' },
    data: { title, slug, type: 'section', status: 2 },
  })
  expect(response.ok(), await response.text()).toBe(true)
  return (await response.json()) as { '@id': string; id: string; slug: string }
}

async function seedSkinsConfig(request: APIRequestContext, token: string, config: Record<string, { name: string }>) {
  const response = await request.post(`${BACKEND_BASE_URL}/api/site_settings`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/ld+json' },
    data: { title: 'skins', data: config },
  })
  expect(response.ok(), await response.text()).toBe(true)
}

test('a page created under a real, API-persisted section pre-selects the configured skin', async ({
  page,
  request,
}) => {
  const token = await loginAsAdmin(request)
  const slug = `e2e-news-${Date.now()}`

  const section = await createRootSection(request, token, `E2E News ${Date.now()}`, slug)
  await seedSkinsConfig(request, token, { [slug]: { name: 'news' } })

  await loginAndPrimeAdminSession(page, request)
  await page.goto(`${ADMIN_BASE_URL}/admin.html#/articles/new?type=page&parentId=${section.id}`, {
    waitUntil: 'networkidle',
  })

  await expect(page.locator('.form-label:has-text("Skin") + div .fw-semibold')).toHaveText('News')
})

test('a page created under a section absent from the skins config falls back to "Default"', async ({
  page,
  request,
}) => {
  const token = await loginAsAdmin(request)
  const slug = `e2e-plain-${Date.now()}`

  const section = await createRootSection(request, token, `E2E Plain ${Date.now()}`, slug)

  await loginAndPrimeAdminSession(page, request)
  await page.goto(`${ADMIN_BASE_URL}/admin.html#/articles/new?type=page&parentId=${section.id}`, {
    waitUntil: 'networkidle',
  })

  await expect(page.locator('.form-label:has-text("Skin") + div .fw-semibold')).toHaveText('Default')
})
