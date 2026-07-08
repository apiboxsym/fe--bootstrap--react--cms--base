import test from 'node:test'
import assert from 'node:assert/strict'
import settingsData from '../src/shared/config/settings.json' with { type: 'json' }
import { siteSettingsCache } from '../src/shared/config/siteSettings.ts'
import {
  buildAccordionMenuItems,
  buildArticleHref,
  buildBreadcrumbTailItems,
  buildHomeContentItems,
  buildHomePreviewItems,
  buildMenuTree,
  buildStaticMenuNodes,
  escapeHtml,
  extractSlugFromPath,
  findSearchMatchFields,
  highlightSearchMatch,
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
    parentChain: [],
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

test('buildArticleHref builds a nested root-relative path for sections', () => {
  const href = buildArticleHref(
    buildArticle('leaf', {
      type: 'section',
      slug: 'section-1-1',
      parentChain: [
        { id: 'root', slug: 'section-1', title: 'Section 1' },
      ],
    }),
  )

  assert.equal(href, '/section-1/section-1-1')
})

test('buildArticleHref builds a nested root-relative .html path for pages', () => {
  const href = buildArticleHref(
    buildArticle('leaf', {
      type: 'page',
      slug: 'page-slug',
      parentChain: [
        { id: 'root', slug: 'section-1', title: 'Section 1' },
        { id: 'mid', slug: 'section-1-1', title: 'Section 1.1' },
      ],
    }),
  )

  assert.equal(href, '/section-1/section-1-1/page-slug.html')
})

test('buildArticleHref for a root-level section has no ancestor segments', () => {
  const href = buildArticleHref(
    buildArticle('root', { type: 'section', slug: 'section-1', parentChain: [] }),
  )

  assert.equal(href, '/section-1')
})

test('buildArticleHref uses the raw url for external_url articles regardless of parentChain', () => {
  const href = buildArticleHref(
    buildArticle('a', {
      type: 'external_url',
      url: 'https://example.com',
      parentChain: [{ id: 'root', slug: 'section-1', title: 'Section 1' }],
    }),
  )

  assert.equal(href, 'https://example.com')
})

test('buildArticleHref falls back to root when there is no slug at all', () => {
  const href = buildArticleHref(
    buildArticle('a', { type: 'section', slug: null, parentChain: [] }),
  )

  assert.equal(href, '/')
})

test('buildMenuTree nodes carry the precomputed href and isExternal flag', () => {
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

  assert.equal(node.href, 'https://example.com')
  assert.equal(node.isExternal, true)
})

test('buildArticleHref drops ancestor segments in short style for pages', () => {
  const original = siteSettingsCache.urls.isPageShortUrl
  siteSettingsCache.urls.isPageShortUrl = true

  try {
    const href = buildArticleHref(
      buildArticle('leaf', {
        type: 'page',
        slug: 'page-slug',
        parentChain: [{ id: 'root', slug: 'section-1', title: 'Section 1' }],
      }),
    )

    assert.equal(href, '/page-slug.html')
  } finally {
    siteSettingsCache.urls.isPageShortUrl = original
  }
})

test('buildArticleHref drops ancestor segments in short style for sections', () => {
  const original = siteSettingsCache.urls.isSectionShortUrl
  siteSettingsCache.urls.isSectionShortUrl = true

  try {
    const href = buildArticleHref(
      buildArticle('leaf', {
        type: 'section',
        slug: 'section-1-1',
        parentChain: [{ id: 'root', slug: 'section-1', title: 'Section 1' }],
      }),
    )

    assert.equal(href, '/section-1-1')
  } finally {
    siteSettingsCache.urls.isSectionShortUrl = original
  }
})

test('extractSlugFromPath returns the last segment and strips .html', () => {
  assert.equal(
    extractSlugFromPath('/section-1/section-1-1/leaf-page.html'),
    'leaf-page',
  )
})

test('extractSlugFromPath works for a short, single-level section path', () => {
  assert.equal(extractSlugFromPath('/section-1'), 'section-1')
})

test('extractSlugFromPath ignores a trailing slash', () => {
  assert.equal(extractSlugFromPath('/section-1/'), 'section-1')
})

test('extractSlugFromPath returns an empty string for the root path', () => {
  assert.equal(extractSlugFromPath('/'), '')
})

test('buildBreadcrumbTailItems returns just the active crumb for a root-level article', () => {
  const items = buildBreadcrumbTailItems(
    buildArticle('root', { type: 'section', slug: 'section-1', parentChain: [] }),
  )

  assert.deepEqual(
    items.map((item) => [item.id, item.title, item.href]),
    [['root', 'Article root', '/section-1']],
  )
})

test('buildBreadcrumbTailItems builds one crumb per ancestor, nested style', () => {
  const items = buildBreadcrumbTailItems(
    buildArticle('leaf', {
      type: 'page',
      slug: 'leaf-page',
      parentChain: [
        { id: 'root', slug: 'section-1', title: 'Section 1' },
        { id: 'mid', slug: 'section-1-1', title: 'Section 1.1' },
      ],
    }),
  )

  assert.deepEqual(
    items.map((item) => [item.id, item.title, item.href]),
    [
      ['root', 'Section 1', '/section-1'],
      ['mid', 'Section 1.1', '/section-1/section-1-1'],
      ['leaf', 'Article leaf', '/section-1/section-1-1/leaf-page.html'],
    ],
  )
})

test('buildBreadcrumbTailItems links each ancestor to its own slug only in short section style', () => {
  const original = siteSettingsCache.urls.isSectionShortUrl
  siteSettingsCache.urls.isSectionShortUrl = true

  try {
    const items = buildBreadcrumbTailItems(
      buildArticle('leaf', {
        type: 'page',
        slug: 'leaf-page',
        parentChain: [
          { id: 'root', slug: 'section-1', title: 'Section 1' },
          { id: 'mid', slug: 'section-1-1', title: 'Section 1.1' },
        ],
      }),
    )

    assert.deepEqual(
      items.slice(0, 2).map((item) => item.href),
      ['/section-1', '/section-1-1'],
    )
  } finally {
    siteSettingsCache.urls.isSectionShortUrl = original
  }
})

test('buildAccordionMenuItems returns root items only when there is no current page', () => {
  const articles = [
    buildArticle('root1', { isRoot: true, showInVerticalMenu: true, position: 1 }),
    buildArticle('root2', { isRoot: true, showInVerticalMenu: true, position: 2 }),
    buildArticle('root3', { isRoot: true, showInVerticalMenu: true, position: 3 }),
    buildArticle('other', { isRoot: false, showInVerticalMenu: true, parent: '/api/articles/root2' }),
  ]

  const items = buildAccordionMenuItems(articles, null)

  assert.deepEqual(items.map((item) => item.id), ['root1', 'root2', 'root3'])
  assert.ok(items.every((item) => !item.isActive))
})

test('buildAccordionMenuItems drills into a root item, dropping its siblings', () => {
  const articles = [
    buildArticle('root1', { isRoot: true, showInVerticalMenu: true, position: 1 }),
    buildArticle('root2', { isRoot: true, showInVerticalMenu: true, position: 2, slug: 'root-2' }),
    buildArticle('root3', { isRoot: true, showInVerticalMenu: true, position: 3 }),
    buildArticle('section1', {
      showInVerticalMenu: true,
      position: 1,
      parent: '/api/articles/root2',
    }),
    buildArticle('section2', {
      showInVerticalMenu: true,
      position: 2,
      parent: '/api/articles/root2',
    }),
  ]

  const items = buildAccordionMenuItems(articles, 'root-2')

  assert.deepEqual(items.map((item) => item.id), ['root2', 'section1', 'section2'])
  assert.equal(items[0].isActive, true)
  assert.ok(items.slice(1).every((item) => !item.isActive))
})

test('buildAccordionMenuItems drills into a nested child, dropping its parent and siblings', () => {
  const articles = [
    buildArticle('root2', { isRoot: true, showInVerticalMenu: true, slug: 'root-2' }),
    buildArticle('section1', {
      showInVerticalMenu: true,
      position: 1,
      parent: '/api/articles/root2',
    }),
    buildArticle('section2', {
      showInVerticalMenu: true,
      position: 2,
      parent: '/api/articles/root2',
      slug: 'section-2',
    }),
    buildArticle('section2-1', {
      showInVerticalMenu: true,
      position: 1,
      parent: '/api/articles/section2',
    }),
    buildArticle('section2-2', {
      showInVerticalMenu: true,
      position: 2,
      parent: '/api/articles/section2',
    }),
  ]

  const items = buildAccordionMenuItems(articles, 'section-2')

  assert.deepEqual(items.map((item) => item.id), ['section2', 'section2-1', 'section2-2'])
  assert.equal(items[0].isActive, true)
})

test('buildAccordionMenuItems shows just the active item when it has no eligible children', () => {
  const articles = [
    buildArticle('leaf', { type: 'page', slug: 'leaf-page', showInVerticalMenu: false }),
  ]

  const items = buildAccordionMenuItems(articles, 'leaf-page')

  assert.deepEqual(items.map((item) => item.id), ['leaf'])
  assert.equal(items[0].isActive, true)
})

test('buildAccordionMenuItems falls back to the root list when the slug matches nothing', () => {
  const articles = [
    buildArticle('root1', { isRoot: true, showInVerticalMenu: true, position: 1 }),
  ]

  const items = buildAccordionMenuItems(articles, 'does-not-exist')

  assert.deepEqual(items.map((item) => item.id), ['root1'])
})

test('buildHomePreviewItems only includes showPreviewOnHome articles', () => {
  const articles = [
    buildArticle('a', { showPreviewOnHome: true, position: 1 }),
    buildArticle('b', { showPreviewOnHome: false, position: 2 }),
  ]

  const items = buildHomePreviewItems(articles, 5, 5)

  assert.deepEqual(
    items.map((item) => item.article.id),
    ['a'],
  )
})

test('buildHomePreviewItems caps non-section items at pageLimit, sorted by position', () => {
  const articles = [
    buildArticle('c', { showPreviewOnHome: true, position: 3 }),
    buildArticle('a', { showPreviewOnHome: true, position: 1 }),
    buildArticle('b', { showPreviewOnHome: true, position: 2 }),
  ]

  const items = buildHomePreviewItems(articles, 2, 5)

  assert.deepEqual(
    items.map((item) => item.article.id),
    ['a', 'b'],
  )
})

test('buildHomePreviewItems does not cap section items at the top level', () => {
  const articles = [
    buildArticle('s1', { type: 'section', showPreviewOnHome: true, position: 1 }),
    buildArticle('s2', { type: 'section', showPreviewOnHome: true, position: 2 }),
    buildArticle('s3', { type: 'section', showPreviewOnHome: true, position: 3 }),
  ]

  const items = buildHomePreviewItems(articles, 2, 5)

  assert.deepEqual(
    items.map((item) => item.article.id),
    ['s1', 's2', 's3'],
  )
})

test('buildHomePreviewItems fills a section with its own direct children that are also flagged, capped and sorted', () => {
  const articles = [
    buildArticle('section', { type: 'section', showPreviewOnHome: true }),
    buildArticle('child-c', { parent: '/api/articles/section', position: 3, showPreviewOnHome: true }),
    buildArticle('child-a', { parent: '/api/articles/section', position: 1, showPreviewOnHome: true }),
    buildArticle('child-b', { parent: '/api/articles/section', position: 2, showPreviewOnHome: true }),
    buildArticle('grandchild', { parent: '/api/articles/child-a', position: 1 }),
  ]

  const items = buildHomePreviewItems(articles, 5, 2)

  assert.equal(items.length, 1)
  assert.equal(items[0].kind, 'section')
  assert.deepEqual(
    items[0].kind === 'section' ? items[0].children.map((child) => child.id) : [],
    ['child-a', 'child-b'],
  )
})

test('buildHomePreviewItems excludes a section child that does not carry the flag itself', () => {
  const articles = [
    buildArticle('section', { type: 'section', showPreviewOnHome: true }),
    buildArticle('child-flagged', { parent: '/api/articles/section', position: 1, showPreviewOnHome: true }),
    buildArticle('child-unflagged', { parent: '/api/articles/section', position: 2, showPreviewOnHome: false }),
  ]

  const items = buildHomePreviewItems(articles, 5, 5)

  assert.equal(items.length, 1)
  assert.equal(items[0].kind, 'section')
  assert.deepEqual(
    items[0].kind === 'section' ? items[0].children.map((child) => child.id) : [],
    ['child-flagged'],
  )
})

test('buildHomePreviewItems skips a flagged section at the top level when its own parent section is also flagged', () => {
  const articles = [
    buildArticle('news', { type: 'section', showPreviewOnHome: true }),
    buildArticle('cars', {
      type: 'section',
      parent: '/api/articles/news',
      position: 1,
      showPreviewOnHome: true,
    }),
    buildArticle('bmw', {
      parent: '/api/articles/cars',
      position: 1,
      showPreviewOnHome: false,
    }),
  ]

  const items = buildHomePreviewItems(articles, 5, 5)

  assert.equal(items.length, 1)
  assert.equal(items[0].article.id, 'news')
  assert.equal(items[0].kind, 'section')
  assert.deepEqual(
    items[0].kind === 'section' ? items[0].children.map((child) => child.id) : [],
    ['cars'],
  )
})

test('buildHomeContentItems only includes showContentOnHome articles, independent of showPreviewOnHome', () => {
  const articles = [
    buildArticle('a', { showContentOnHome: true, showPreviewOnHome: false, position: 1 }),
    buildArticle('b', { showContentOnHome: false, showPreviewOnHome: true, position: 2 }),
  ]

  const items = buildHomeContentItems(articles, 5, 5)

  assert.deepEqual(
    items.map((item) => item.article.id),
    ['a'],
  )
})

test('buildHomeContentItems fills a section with its own direct children that are also flagged, same shape as buildHomePreviewItems', () => {
  const articles = [
    buildArticle('section', { type: 'section', showContentOnHome: true }),
    buildArticle('child-b', { parent: '/api/articles/section', position: 2, showContentOnHome: true }),
    buildArticle('child-a', { parent: '/api/articles/section', position: 1, showContentOnHome: true }),
    buildArticle('child-unflagged', { parent: '/api/articles/section', position: 3, showContentOnHome: false }),
  ]

  const items = buildHomeContentItems(articles, 5, 5)

  assert.equal(items.length, 1)
  assert.equal(items[0].kind, 'section')
  assert.deepEqual(
    items[0].kind === 'section' ? items[0].children.map((child) => child.id) : [],
    ['child-a', 'child-b'],
  )
})

test('findSearchMatchFields reports every field the (case-insensitive) query matches', () => {
  const article = buildArticle('a', {
    title: 'A Widget Guide',
    preview: '<p>Learn about gadgets</p>',
    content: '<p>Some unrelated body text</p>',
  })

  assert.deepEqual(findSearchMatchFields(article, 'widget'), ['title'])
  assert.deepEqual(findSearchMatchFields(article, 'GADGET'), ['preview'])
  assert.deepEqual(findSearchMatchFields(article, 'unrelated'), ['content'])
  assert.deepEqual(findSearchMatchFields(article, 'nope'), [])
})

test('findSearchMatchFields ignores HTML tags when matching preview/content', () => {
  const article = buildArticle('a', {
    title: 'Title',
    preview: '<p class="widget">plain text</p>',
  })

  assert.deepEqual(findSearchMatchFields(article, 'widget'), [])
  assert.deepEqual(findSearchMatchFields(article, 'plain text'), ['preview'])
})

test('findSearchMatchFields returns an empty list for a blank query', () => {
  const article = buildArticle('a', { title: 'Title' })

  assert.deepEqual(findSearchMatchFields(article, '  '), [])
})

test('escapeHtml escapes special characters', () => {
  assert.equal(
    escapeHtml(`<script>alert("x")</script> & 'quote'`),
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;quote&#39;',
  )
})

test('highlightSearchMatch wraps every case-insensitive occurrence in a badge span', () => {
  assert.equal(
    highlightSearchMatch('A Widget and another widget', 'widget'),
    'A <span class="badge text-bg-secondary">Widget</span> and another <span class="badge text-bg-secondary">widget</span>',
  )
})

test('highlightSearchMatch only replaces within text nodes, not inside tags/attributes', () => {
  assert.equal(
    highlightSearchMatch('<p class="widget-box">has widget here</p>', 'widget'),
    '<p class="widget-box">has <span class="badge text-bg-secondary">widget</span> here</p>',
  )
})

test('highlightSearchMatch returns the input unchanged for a blank query', () => {
  assert.equal(highlightSearchMatch('some text', '  '), 'some text')
})

test('buildStaticMenuNodes converts the configured group for a position into external MenuNodes', () => {
  const original = settingsData.staticMenuLinks
  settingsData.staticMenuLinks = [
    { position: 'top_menu', items: [{ title: 'Sitemap', url: '/sitemap.xml' }] },
    { position: 'footer', items: [{ title: 'Email', url: 'my@email.com' }] },
  ]

  try {
    const topMenuNodes = buildStaticMenuNodes('top_menu')
    assert.equal(topMenuNodes.length, 1)
    assert.equal(topMenuNodes[0].title, 'Sitemap')
    assert.equal(topMenuNodes[0].href, '/sitemap.xml')
    assert.equal(topMenuNodes[0].isExternal, true)
    assert.deepEqual(topMenuNodes[0].children, [])

    assert.deepEqual(buildStaticMenuNodes('vertical_menu'), [])
  } finally {
    settingsData.staticMenuLinks = original
  }
})
