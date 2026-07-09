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
  imagePresets: {
    article: [{ key: '600x600', width: 600, height: 600 }],
  },
  i18n: { lang: 'en' },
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
        member: [{ '@id': '/api/site_settings/1', id: '1', title: 'site', data: validData }],
      }),
    () => fetchSiteSettings(),
  )

  assert.equal(result.data.general.siteName, 'Site')
  assert.equal(result.data.pagination.articlesItemsPerPage, 10)
  // "tree" (backend's full-nested-tree value) normalizes to the frontend's "all"
  assert.equal(result.data.menu.verticalMenuType, 'all')
  // staticMenuLinks is still optional/absent from "data" and degrades to an empty default.
  assert.deepEqual(result.data.staticMenuLinks, [])
  assert.deepEqual(result.data.imagePresets, { article: [{ key: '600x600', width: 600, height: 600 }] })
  // Every required group was present — nothing missing, record id surfaced for a future repair write.
  assert.deepEqual(result.missingGroups, [])
  assert.equal(result.recordId, '1')
})

test('fetchSiteSettings parses staticMenuLinks/imagePresets when the backend provides them', async () => {
  const result = await withStubbedFetch(
    async () =>
      jsonResponse({
        member: [
          {
            '@id': '/api/site_settings/1',
            title: 'site',
            data: {
              ...validData,
              staticMenuLinks: [
                { position: 'top_menu', items: [{ title: 'Sitemap', url: '/sitemap.xml' }] },
                { position: 'footer', items: [{ title: 'Email', url: 'my@email.com' }] },
              ],
              imagePresets: {
                article: [{ key: '600x600', width: 600, height: 600 }],
              },
            },
          },
        ],
      }),
    () => fetchSiteSettings(),
  )

  assert.deepEqual(result.data.staticMenuLinks, [
    { position: 'top_menu', items: [{ title: 'Sitemap', url: '/sitemap.xml' }] },
    { position: 'footer', items: [{ title: 'Email', url: 'my@email.com' }] },
  ])
  assert.deepEqual(result.data.imagePresets, {
    article: [{ key: '600x600', width: 600, height: 600 }],
  })
})

test('fetchSiteSettings ignores malformed staticMenuLinks/imagePresets entries instead of throwing', async () => {
  const result = await withStubbedFetch(
    async () =>
      jsonResponse({
        member: [
          {
            '@id': '/api/site_settings/1',
            title: 'site',
            data: {
              ...validData,
              staticMenuLinks: [
                { position: 'not_a_real_position', items: [{ title: 'X', url: '/x' }] },
                { position: 'footer', items: 'not-an-array' },
                { position: 'top_menu', items: [{ title: 'Sitemap' }] },
              ],
              imagePresets: {
                article: [{ key: '600x600', width: 'wide', height: 600 }],
                bad: 'not-an-array',
              },
            },
          },
        ],
      }),
    () => fetchSiteSettings(),
  )

  // The first two groups are dropped entirely (bad position / non-array `items`);
  // the third's position/items shape is valid, but its one item lacks `url`, so
  // the group survives with an empty `items` list instead of being dropped.
  assert.deepEqual(result.data.staticMenuLinks, [{ position: 'top_menu', items: [] }])
  assert.deepEqual(result.data.imagePresets, { article: [] })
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

test('fetchSiteSettings falls back to system defaults for every group when no "site" record is present, instead of throwing', async () => {
  const result = await withStubbedFetch(
    async () => jsonResponse({ member: [] }),
    () => fetchSiteSettings(),
  )

  assert.deepEqual(
    [...result.missingGroups].sort(),
    ['general', 'home', 'i18n', 'imagePresets', 'menu', 'pagination', 'seo', 'ui', 'urls', 'footer'].sort(),
  )
  assert.equal(result.recordId, undefined)
  // System defaults, not an error — "" for required strings, "tree" normalized to "all", etc.
  assert.equal(result.data.general.siteName, '')
  assert.equal(result.data.menu.verticalMenuType, 'all')
  // imagePresets is now a system group too — falls back to the real 600x600/150x150 defaults, not `{}`.
  assert.deepEqual(result.data.imagePresets, {
    article: [
      { key: '600x600', width: 600, height: 600 },
      { key: '150x150', width: 150, height: 150 },
    ],
  })
  // i18n is a system group too — falls back to the real default language, not blocking the app.
  assert.deepEqual(result.data.i18n, { lang: 'en' })
})

test('fetchSiteSettings falls back to the system default for a single missing group, leaving the rest untouched', async () => {
  const { seo: _omitted, ...dataWithoutSeo } = validData

  const result = await withStubbedFetch(
    async () =>
      jsonResponse({
        member: [{ '@id': '/x', id: '1', title: 'site', data: dataWithoutSeo }],
      }),
    () => fetchSiteSettings(),
  )

  assert.deepEqual(result.missingGroups, ['seo'])
  assert.equal(result.recordId, '1')
  assert.equal(result.data.seo.metaTitle, '')
  assert.equal(result.data.general.siteName, 'Site')
})

test('fetchSiteSettings falls back to all defaults when the "site" record exists but has no "data" at all (not just missing individual groups)', async () => {
  const result = await withStubbedFetch(
    async () =>
      jsonResponse({
        member: [{ '@id': '/x', id: '1', title: 'site' }],
      }),
    () => fetchSiteSettings(),
  )

  assert.equal(result.missingGroups.length, 10)
  assert.equal(result.recordId, '1')
  assert.equal(result.data.general.siteName, '')
  assert.deepEqual(result.data.staticMenuLinks, [])
  assert.deepEqual(result.data.imagePresets, {
    article: [
      { key: '600x600', width: 600, height: 600 },
      { key: '150x150', width: 150, height: 150 },
    ],
  })
  assert.deepEqual(result.data.i18n, { lang: 'en' })
})

test('fetchSiteSettings treats a non-"site" record the same as no record at all', async () => {
  const result = await withStubbedFetch(
    async () =>
      jsonResponse({
        member: [{ '@id': '/x', id: '1', title: 'other', data: validData }],
      }),
    () => fetchSiteSettings(),
  )

  assert.equal(result.missingGroups.length, 10)
  assert.equal(result.recordId, undefined)
})
