import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildArticleChildrenPath,
  buildArticleSearchPath,
} from '../src/public/features/articles/publicArticlesApi.ts'
import { getArticlesItemsPerPage } from '../src/shared/config/siteSettings.ts'

test('buildArticleChildrenPath filters by parentId, published status, and id-cursor order', () => {
  assert.equal(
    buildArticleChildrenPath('section-1'),
    `/articles?parentId=section-1&status=2&order[id]=desc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})

test('buildArticleChildrenPath encodes the parent id', () => {
  assert.equal(
    buildArticleChildrenPath('a b'),
    `/articles?parentId=a%20b&status=2&order[id]=desc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})

test('buildArticleSearchPath filters by search term, published status, and id-cursor order', () => {
  assert.equal(
    buildArticleSearchPath('widget'),
    `/articles?search=widget&status=2&order[id]=desc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})

test('buildArticleSearchPath encodes the search term', () => {
  assert.equal(
    buildArticleSearchPath('a b&c'),
    `/articles?search=a%20b%26c&status=2&order[id]=desc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})
