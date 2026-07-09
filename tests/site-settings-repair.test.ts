import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildSystemSiteSettingsRepairPayload,
  getSystemSiteSettingsDefault,
} from '../src/shared/config/siteSettingsApi.ts'
import {
  getMissingSystemGroups,
  getSiteSettingsRecordId,
  loadSiteSettings,
  markSystemGroupsRepaired,
} from '../src/shared/config/siteSettings.ts'

test('getSystemSiteSettingsDefault returns the seeded default for a known group', () => {
  assert.deepEqual(getSystemSiteSettingsDefault('menu'), { verticalMenuType: 'tree' })
})

test('getSystemSiteSettingsDefault returns the real image preset defaults for "imagePresets"', () => {
  assert.deepEqual(getSystemSiteSettingsDefault('imagePresets'), {
    article: [
      { key: '600x600', width: 600, height: 600 },
      { key: '150x150', width: 150, height: 150 },
    ],
  })
})

test('buildSystemSiteSettingsRepairPayload builds one entry per missing group from system defaults', () => {
  const payload = buildSystemSiteSettingsRepairPayload(['seo', 'ui'])

  assert.deepEqual(payload, {
    seo: { metaTitle: '', metaDescription: '' },
    ui: { showPageLoadingModal: false, showPagePreview: false },
  })
})

test('loadSiteSettings surfaces missing groups/record id; markSystemGroupsRepaired clears them', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = (async () =>
    new Response(
      JSON.stringify({
        member: [
          {
            '@id': '/api/site_settings/repair-1',
            id: 'repair-1',
            title: 'site',
            data: {
              // "seo" intentionally omitted
              footer: {},
              urls: { isPageShortUrl: false, isSectionShortUrl: false },
              general: { siteName: 'Site', homeTitle: 'Home', logoUrl: '' },
              menu: { verticalMenuType: 'tree' },
              ui: { showPageLoadingModal: false, showPagePreview: false },
              home: { homePreviewPageLimit: 5, homePreviewSectionChildrenLimit: 6 },
              pagination: {
                articlesItemsPerPage: 10,
                articleImagesItemsPerPage: 10,
                useArticleImagesCursorPagination: false,
              },
              imagePresets: {
                article: [{ key: '600x600', width: 600, height: 600 }],
              },
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/ld+json' } },
    )) as typeof fetch

  try {
    await loadSiteSettings()
  } finally {
    globalThis.fetch = originalFetch
  }

  assert.deepEqual(getMissingSystemGroups(), ['seo'])
  assert.equal(getSiteSettingsRecordId(), 'repair-1')

  markSystemGroupsRepaired('repair-1')

  assert.deepEqual(getMissingSystemGroups(), [])
  assert.equal(getSiteSettingsRecordId(), 'repair-1')
})
