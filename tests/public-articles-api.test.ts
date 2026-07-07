import test from 'node:test'
import assert from 'node:assert/strict'
import { buildArticleChildrenPath } from '../src/public/features/articles/publicArticlesApi.ts'
import { getArticlesItemsPerPage } from '../src/shared/config/settings.ts'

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
