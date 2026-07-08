import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildRestoreFormState,
  buildSoftDeleteFormState,
  createSiteSettingFormState,
  emptySiteSettingFormState,
  isProtectedSiteSetting,
  normalizeSiteSettingData,
  summarizeData,
  toSiteSettingUpsertPayload,
  validateSiteSettingFormState,
} from '../src/admin/features/siteSettings/siteSettingFormTypes.ts'
import type { SiteSettingRecord } from '../src/admin/features/siteSettings/siteSettingsApi.ts'

test('isProtectedSiteSetting matches only the exact "site" title', () => {
  assert.equal(isProtectedSiteSetting('site'), true)
  assert.equal(isProtectedSiteSetting('  site  '), true)
  assert.equal(isProtectedSiteSetting('Site'), false)
  assert.equal(isProtectedSiteSetting('other'), false)
})

test('normalizeSiteSettingData falls back to an empty object for null/undefined/non-object data', () => {
  assert.deepEqual(normalizeSiteSettingData(null), {})
  assert.deepEqual(normalizeSiteSettingData(undefined), {})
})

test('normalizeSiteSettingData preserves objects and arrays as-is', () => {
  assert.deepEqual(normalizeSiteSettingData({ a: 1 }), { a: 1 })
  assert.deepEqual(normalizeSiteSettingData([1, 2, 3]), [1, 2, 3])
})

test('summarizeData describes object key count and array item count', () => {
  assert.equal(summarizeData({}), 'Object (0 keys)')
  assert.equal(summarizeData({ a: 1 }), 'Object (1 key)')
  assert.equal(summarizeData({ a: 1, b: 2 }), 'Object (2 keys)')
  assert.equal(summarizeData([]), 'Array (0 items)')
  assert.equal(summarizeData([1]), 'Array (1 item)')
  assert.equal(summarizeData([1, 2]), 'Array (2 items)')
})

test('createSiteSettingFormState returns the empty state when no record is given', () => {
  assert.deepEqual(createSiteSettingFormState(), emptySiteSettingFormState)
})

test('createSiteSettingFormState maps a loaded record into form state', () => {
  const record: SiteSettingRecord = {
    '@id': '/api/site_settings/1',
    id: '1',
    title: 'site',
    data: { seo: { metaTitle: 'Title' } },
    status: 2,
    deletedAt: null,
  }

  const form = createSiteSettingFormState(record)

  assert.equal(form.siteSettingIri, '/api/site_settings/1')
  assert.equal(form.title, 'site')
  assert.deepEqual(form.data, { seo: { metaTitle: 'Title' } })
  assert.equal(form.status, '2')
  assert.equal(form.deletedAt, '')
})

test('createSiteSettingFormState defaults status to "2" when the record has none', () => {
  const record: SiteSettingRecord = { '@id': '/api/site_settings/1', title: 'x' }
  assert.equal(createSiteSettingFormState(record).status, '2')
})

test('toSiteSettingUpsertPayload trims title and normalizes deletedAt/status', () => {
  const payload = toSiteSettingUpsertPayload({
    siteSettingIri: '/api/site_settings/1',
    title: '  site  ',
    data: { a: 1 },
    status: '4',
    deletedAt: '2026-07-08T18:00:00+00:00',
  })

  assert.deepEqual(payload, {
    title: 'site',
    data: { a: 1 },
    status: 4,
    deletedAt: '2026-07-08T18:00:00+00:00',
  })
})

test('toSiteSettingUpsertPayload always sends Active (2) unless the form status is Deleted (4)', () => {
  const base = { siteSettingIri: '/api/site_settings/1', title: 'x', data: {}, deletedAt: '' }

  assert.equal(toSiteSettingUpsertPayload({ ...base, status: '1' }).status, 2)
  assert.equal(toSiteSettingUpsertPayload({ ...base, status: '2' }).status, 2)
  assert.equal(toSiteSettingUpsertPayload({ ...base, status: '3' }).status, 2)
  assert.equal(toSiteSettingUpsertPayload({ ...base, status: '4' }).status, 4)
})

test('toSiteSettingUpsertPayload sends null deletedAt when empty', () => {
  const payload = toSiteSettingUpsertPayload({
    ...emptySiteSettingFormState,
    title: 'x',
  })

  assert.equal(payload.deletedAt, null)
})

test('validateSiteSettingFormState rejects an empty/whitespace-only title', () => {
  assert.equal(
    validateSiteSettingFormState({ ...emptySiteSettingFormState, title: '' }),
    'Title is required.',
  )
  assert.equal(
    validateSiteSettingFormState({ ...emptySiteSettingFormState, title: '   ' }),
    'Title is required.',
  )
  assert.equal(
    validateSiteSettingFormState({ ...emptySiteSettingFormState, title: 'x' }),
    null,
  )
})

test('buildSoftDeleteFormState marks the record as deleted', () => {
  const next = buildSoftDeleteFormState(
    { ...emptySiteSettingFormState, title: 'x', status: '2' },
    '2026-07-08T18:00:00+00:00',
  )

  assert.equal(next.status, '4')
  assert.equal(next.deletedAt, '2026-07-08T18:00:00+00:00')
})

test('buildRestoreFormState clears the deleted state', () => {
  const next = buildRestoreFormState({
    ...emptySiteSettingFormState,
    title: 'x',
    status: '4',
    deletedAt: '2026-07-08T18:00:00+00:00',
  })

  assert.equal(next.status, '2')
  assert.equal(next.deletedAt, '')
})
