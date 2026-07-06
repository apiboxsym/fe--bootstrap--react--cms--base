import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMenuNodeHref,
  buildMenuTree,
  isExternalMenuNode,
} from '../src/public/features/articles/publicMenuHelpers.ts'
import type { PublicArticleRecord } from '../src/public/features/articles/publicArticlesApi.ts'

function buildArticle(
  id: string,
  overrides: Partial<PublicArticleRecord> = {},
): PublicArticleRecord {
  return {
    '@id': `/api/articles/${id}`,
    id,
    title: `Article ${id}`,
    slug: id,
    type: 'page',
    position: 0,
    ...overrides,
  }
}

test('buildMenuTree only includes flagged articles', () => {
  const articles = [
    buildArticle('a', { showInHorizontalMenu: true }),
    buildArticle('b', { showInHorizontalMenu: false }),
  ]

  const tree = buildMenuTree(articles, 'showInHorizontalMenu')

  assert.deepEqual(tree.map((node) => node.id), ['a'])
})

test('buildMenuTree nests children under their flagged parent', () => {
  const articles = [
    buildArticle('root', { showInVerticalMenu: true, position: 1 }),
    buildArticle('child', {
      showInVerticalMenu: true,
      position: 1,
      parent: '/api/articles/root',
    }),
  ]

  const tree = buildMenuTree(articles, 'showInVerticalMenu')

  assert.equal(tree.length, 1)
  assert.equal(tree[0].id, 'root')
  assert.equal(tree[0].children.length, 1)
  assert.equal(tree[0].children[0].id, 'child')
})

test('buildMenuTree treats a flagged child as root when its parent is not flagged', () => {
  const articles = [
    buildArticle('root', { showInVerticalMenu: false }),
    buildArticle('child', {
      showInVerticalMenu: true,
      parent: '/api/articles/root',
    }),
  ]

  const tree = buildMenuTree(articles, 'showInVerticalMenu')

  assert.equal(tree.length, 1)
  assert.equal(tree[0].id, 'child')
  assert.equal(tree[0].children.length, 0)
})

test('buildMenuTree sorts siblings by position ascending, recursively', () => {
  const articles = [
    buildArticle('second', { showInHorizontalMenu: true, position: 2 }),
    buildArticle('first', { showInHorizontalMenu: true, position: 1 }),
    buildArticle('first-child-b', {
      showInHorizontalMenu: true,
      position: 2,
      parent: '/api/articles/first',
    }),
    buildArticle('first-child-a', {
      showInHorizontalMenu: true,
      position: 1,
      parent: '/api/articles/first',
    }),
  ]

  const tree = buildMenuTree(articles, 'showInHorizontalMenu')

  assert.deepEqual(tree.map((node) => node.id), ['first', 'second'])
  assert.deepEqual(
    tree[0].children.map((node) => node.id),
    ['first-child-a', 'first-child-b'],
  )
})

test('buildMenuTree resolves parent from an embedded parent object', () => {
  const articles = [
    buildArticle('root', { showInFooterMenu: true }),
    buildArticle('child', {
      showInFooterMenu: true,
      parent: buildArticle('root'),
    }),
  ]

  const tree = buildMenuTree(articles, 'showInFooterMenu')

  assert.equal(tree.length, 1)
  assert.equal(tree[0].children[0]?.id, 'child')
})

test('buildMenuNodeHref uses the slug for regular pages', () => {
  const [node] = buildMenuTree(
    [buildArticle('a', { showInHorizontalMenu: true, slug: 'about' })],
    'showInHorizontalMenu',
  )

  assert.equal(buildMenuNodeHref(node), '/about')
})

test('buildMenuNodeHref uses the raw url for external_url articles', () => {
  const [node] = buildMenuTree(
    [
      buildArticle('a', {
        showInHorizontalMenu: true,
        type: 'external_url',
        url: 'https://example.com',
      }),
    ],
    'showInHorizontalMenu',
  )

  assert.equal(buildMenuNodeHref(node), 'https://example.com')
  assert.equal(isExternalMenuNode(node), true)
})

test('buildMenuNodeHref falls back to root when slug is missing', () => {
  const [node] = buildMenuTree(
    [buildArticle('a', { showInHorizontalMenu: true, slug: null })],
    'showInHorizontalMenu',
  )

  assert.equal(buildMenuNodeHref(node), '/')
})
