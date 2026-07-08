import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchSiteSettings } from '../src/shared/config/siteSettingsApi.ts'

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/ld+json; charset=utf-8' },
  })
}

const validData = {
  seo: { metaTitle: 'Title', metaDescription: 'Description' },
  footer: { copyright: '© Co', showSocialLinks: true },
  urls: { isPageShortUrl: false, isSectionShortUrl: true },
  general: { siteName: 'Site', homeTitle: 'Home', logoUrl: '' },
  menu: { verticalMenuType: 'tree' },
  ui: { showPageLoadingModal: false, showPagePreview: true },
  home: { homePreviewPageLimit: 5, homePreviewSectionChildrenLimit: 6 },
  pagination: {
    articlesItemsPerPage: 10,
    articleImagesItemsPerPage: 20,
    useArticleImagesCursorPagination: false,
  },
}

async function withStubbedFetch<T>(handler: typeof fetch, fn: () => Promise<T>): Promise<T> {
  const originalFetch = globalThis.fetch
  globalThis.fetch = handler
  try {
    return await fn()
  } finally {
    globalThis.fetch = originalFetch
  }
}

test('fetchSiteSettings parses the new title/data record shape (post site-settings-to-DB migration)', async () => {
  const result = await withStubbedFetch(
    async () =>
      jsonResponse({
        member: [{ '@id': '/api/site_settings/1', title: 'site', data: validData }],
      }),
    () => fetchSiteSettings(),
  )

  assert.equal(result.general.siteName, 'Site')
  assert.equal(result.pagination.articlesItemsPerPage, 10)
  // "tree" (backend's full-nested-tree value) normalizes to the frontend's "all"
  assert.equal(result.menu.verticalMenuType, 'all')
})

test('fetchSiteSettings requests the title=site filter, not the old names[] params', async () => {
  let requestedUrl = ''

  await withStubbedFetch(
    async (input) => {
      requestedUrl = String(input)
      return jsonResponse({ member: [{ '@id': '/x', title: 'site', data: validData }] })
    },
    () => fetchSiteSettings(),
  )

  assert.match(requestedUrl, /[?&]title=site\b/)
  assert.doesNotMatch(requestedUrl, /names%5B%5D/)
})

test('fetchSiteSettings throws when no "site" record is present', async () => {
  await assert.rejects(
    () =>
      withStubbedFetch(
        async () => jsonResponse({ member: [] }),
        () => fetchSiteSettings(),
      ),
    /Missing "site" site_settings record/,
  )
})

test('fetchSiteSettings throws when a group is missing from "data"', async () => {
  const { seo: _omitted, ...dataWithoutSeo } = validData

  await assert.rejects(
    () =>
      withStubbedFetch(
        async () =>
          jsonResponse({
            member: [{ '@id': '/x', title: 'site', data: dataWithoutSeo }],
          }),
        () => fetchSiteSettings(),
      ),
    /Missing "seo" group/,
  )
})

test('fetchSiteSettings ignores non-"site" records in the collection', async () => {
  await assert.rejects(
    () =>
      withStubbedFetch(
        async () =>
          jsonResponse({
            member: [{ '@id': '/x', title: 'other', data: validData }],
          }),
        () => fetchSiteSettings(),
      ),
    /Missing "site" site_settings record/,
  )
})
