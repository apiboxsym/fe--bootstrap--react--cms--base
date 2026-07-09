import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  findGeneratedAt,
  formatGeneratedAt,
  sitemapIndentPx,
} from '../src/public/features/sitemap/publicSitemapHelpers.ts'
import type { PublicSitemapEntry } from '../src/public/features/sitemap/publicSitemapApi.ts'

function makeEntry(overrides: Partial<PublicSitemapEntry> = {}): PublicSitemapEntry {
  return {
    id: '1',
    title: 'Entry',
    loc: 'http://example.com/entry',
    lvl: 0,
    ...overrides,
  }
}

test('findGeneratedAt returns the first present value', () => {
  const entries = [
    makeEntry({ id: '1', generatedAt: null }),
    makeEntry({ id: '2', generatedAt: '2026-07-09T03:00:12+00:00' }),
    makeEntry({ id: '3', generatedAt: '2026-07-09T03:00:12+00:00' }),
  ]

  assert.equal(findGeneratedAt(entries), '2026-07-09T03:00:12+00:00')
})

test('findGeneratedAt returns undefined when no entry has one', () => {
  const entries = [makeEntry({ generatedAt: null }), makeEntry({ generatedAt: undefined })]

  assert.equal(findGeneratedAt(entries), undefined)
})

test('formatGeneratedAt formats a valid ISO string', () => {
  const formatted = formatGeneratedAt('2026-07-09T03:00:12+00:00')

  assert.ok(formatted && formatted.includes('2026'))
})

test('formatGeneratedAt returns undefined for missing/unparsable input', () => {
  assert.equal(formatGeneratedAt(undefined), undefined)
  assert.equal(formatGeneratedAt(null), undefined)
  assert.equal(formatGeneratedAt('not-a-date'), undefined)
})

test('sitemapIndentPx scales by lvl and clamps negatives to 0', () => {
  assert.equal(sitemapIndentPx(0), 0)
  assert.equal(sitemapIndentPx(2), 40)
  assert.equal(sitemapIndentPx(-1), 0)
  assert.equal(sitemapIndentPx(2, 10), 20)
})
