import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildArticleCollectionPath,
  buildArticleIriFromId,
  buildArticleMovePath,
  isUuidLike,
  normalizeArticleUpsertPayload,
  parseArticleIdFromIri,
  sanitizeArticleCursorPath,
  toInclusiveEndOfDay,
} from '../src/admin/features/articles/articlesApiHelpers.ts'
import {
  buildRestoreFormState,
  buildSoftDeleteFormState,
  createArticleFormState,
  createNewArticleFormState,
  validateArticleFormState,
} from '../src/admin/features/articles/articleFormTypes.ts'
import { getArticlesItemsPerPage } from '../src/shared/config/siteSettings.ts'

test('buildArticleCollectionPath uses cursor contract by default', () => {
  const path = buildArticleCollectionPath({
    isRoot: true,
    type: 'page',
    parentId: '01977a30-0000-7000-8000-000000000008',
    publicationStatus: '2',
  })

  assert.equal(
    path,
    `/articles?type=page&parentId=01977a30-0000-7000-8000-000000000008&isRoot=true&publicationStatus=2&order%5Bid%5D=desc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})

test('buildArticleCollectionPath supports separate position mode', () => {
  const path = buildArticleCollectionPath(
    {
      isRoot: false,
      status: '2',
      parentId: '01977a30-0000-7000-8000-000000000008',
    },
    'position',
  )

  assert.equal(
    path,
    `/articles?parentId=01977a30-0000-7000-8000-000000000008&isRoot=false&status=2&order%5Bposition%5D=asc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})

test('toInclusiveEndOfDay bumps a bare date to the last instant of that day', () => {
  assert.equal(toInclusiveEndOfDay('2026-07-08'), '2026-07-08T23:59:59')
})

test('toInclusiveEndOfDay leaves an already-full timestamp unchanged', () => {
  assert.equal(toInclusiveEndOfDay('2026-07-08T10:00:00+00:00'), '2026-07-08T10:00:00+00:00')
})

test('buildArticleCollectionPath appends publishedAt[after]/[before], bumping the "before" bound to end-of-day', () => {
  const path = buildArticleCollectionPath({
    publishedAfter: '2026-01-01',
    publishedBefore: '2026-07-08',
  })

  assert.equal(
    path,
    `/articles?publishedAt%5Bafter%5D=2026-01-01&publishedAt%5Bbefore%5D=2026-07-08T23%3A59%3A59&order%5Bid%5D=desc&itemsPerPage=${getArticlesItemsPerPage()}`,
  )
})

test('buildArticleCollectionPath omits publishedAt params entirely when both are blank', () => {
  const path = buildArticleCollectionPath({ publishedAfter: '', publishedBefore: '  ' })

  assert.equal(path, `/articles?order%5Bid%5D=desc&itemsPerPage=${getArticlesItemsPerPage()}`)
})

test('buildArticleMovePath appends move to article iri', () => {
  assert.equal(
    buildArticleMovePath('/api/articles/01977a30-0000-7000-8000-000000000008'),
    '/api/articles/01977a30-0000-7000-8000-000000000008/move',
  )
})

test('buildArticleMovePath trims trailing slash before appending move', () => {
  assert.equal(
    buildArticleMovePath('/api/articles/01977a30-0000-7000-8000-000000000008/'),
    '/api/articles/01977a30-0000-7000-8000-000000000008/move',
  )
})

test('normalizeArticleUpsertPayload keeps slug empty for backend generation', () => {
  const payload = normalizeArticleUpsertPayload({
    title: '  Example title  ',
    type: 'page',
    slug: '   ',
    parent: '   ',
    publishedAt: '   ',
    deletedAt: '   ',
  })

  assert.deepEqual(payload, {
    title: 'Example title',
    preview: undefined,
    content: undefined,
    publishedAt: null,
    type: 'page',
    parent: null,
    slug: '',
    url: undefined,
    showPreviewOnHome: false,
    showContentOnHome: false,
    showInHorizontalMenu: false,
    showInVerticalMenu: false,
    showInFooterMenu: false,
    metaTitle: undefined,
    metaDescription: undefined,
    skin: null,
    publicationStatus: undefined,
    status: undefined,
    deletedAt: null,
  })
})

test('normalizeArticleUpsertPayload preserves explicit parent iri and booleans', () => {
  const payload = normalizeArticleUpsertPayload({
    title: 'Child page',
    type: 'page',
    parent: '/api/articles/01977a30-0000-7000-8000-000000000008',
    showInHorizontalMenu: true,
    showContentOnHome: true,
    publicationStatus: 2,
    status: 2,
  })

  assert.equal(
    payload.parent,
    '/api/articles/01977a30-0000-7000-8000-000000000008',
  )
  assert.equal(payload.showInHorizontalMenu, true)
  assert.equal(payload.showContentOnHome, true)
  assert.equal(payload.publicationStatus, 2)
  assert.equal(payload.status, 2)
})

test('validateArticleFormState rejects non-section root records', () => {
  const error = validateArticleFormState(
    {
      articleIri: undefined,
      title: 'Root page',
      preview: '',
      content: '',
      publishedAt: '',
      type: 'page',
      parent: '',
      slug: '',
      url: '',
      showPreviewOnHome: false,
      showContentOnHome: false,
      showInHorizontalMenu: false,
      showInVerticalMenu: false,
      showInFooterMenu: false,
      metaTitle: '',
      metaDescription: '',
      publicationStatus: '1',
      status: '2',
      deletedAt: '',
    },
    [],
  )

  assert.equal(error, 'Root articles must use type `section`.')
})

test('validateArticleFormState rejects external_url without url', () => {
  const error = validateArticleFormState(
    {
      articleIri: undefined,
      title: 'External link',
      preview: '',
      content: '',
      publishedAt: '',
      type: 'external_url',
      parent: '/api/articles/root-section',
      slug: '',
      url: '',
      showPreviewOnHome: false,
      showContentOnHome: false,
      showInHorizontalMenu: false,
      showInVerticalMenu: false,
      showInFooterMenu: false,
      metaTitle: '',
      metaDescription: '',
      publicationStatus: '1',
      status: '2',
      deletedAt: '',
    },
    [],
  )

  assert.equal(error, 'External URL articles require the `url` field.')
})

test('validateArticleFormState rejects non-section parent when it is known', () => {
  const error = validateArticleFormState(
    {
      articleIri: undefined,
      title: 'Child page',
      preview: '',
      content: '',
      publishedAt: '',
      type: 'page',
      parent: 'not-a-section',
      slug: '',
      url: '',
      showPreviewOnHome: false,
      showContentOnHome: false,
      showInHorizontalMenu: false,
      showInVerticalMenu: false,
      showInFooterMenu: false,
      metaTitle: '',
      metaDescription: '',
      publicationStatus: '1',
      status: '2',
      deletedAt: '',
    },
    [
      {
        '@id': '/api/articles/not-a-section',
        title: 'Page parent',
        type: 'page',
      },
    ],
  )

  assert.equal(error, 'Selected parent must be a section.')
})

test('buildSoftDeleteFormState marks article as deleted', () => {
  const next = buildSoftDeleteFormState(
    {
      articleIri: '/api/articles/1',
      title: 'Article',
      preview: '',
      content: '',
      publishedAt: '',
      type: 'page',
      parent: '/api/articles/root-section',
      slug: '',
      url: '',
      showPreviewOnHome: false,
      showContentOnHome: false,
      showInHorizontalMenu: false,
      showInVerticalMenu: false,
      showInFooterMenu: false,
      metaTitle: '',
      metaDescription: '',
      publicationStatus: '2',
      status: '2',
      deletedAt: '',
    },
    '2026-07-04T10:00:00+00:00',
  )

  assert.equal(next.status, '4')
  assert.equal(next.deletedAt, '2026-07-04T10:00:00+00:00')
})

test('buildRestoreFormState clears deleted state', () => {
  const next = buildRestoreFormState({
    articleIri: '/api/articles/1',
    title: 'Article',
    preview: '',
    content: '',
    publishedAt: '',
    type: 'page',
    parent: '/api/articles/root-section',
    slug: '',
    url: '',
    showPreviewOnHome: false,
    showContentOnHome: false,
    showInHorizontalMenu: false,
    showInVerticalMenu: false,
    showInFooterMenu: false,
    metaTitle: '',
    metaDescription: '',
    publicationStatus: '2',
    status: '4',
    deletedAt: '2026-07-04T10:00:00+00:00',
  })

  assert.equal(next.status, '2')
  assert.equal(next.deletedAt, '')
})

test('buildArticleIriFromId creates canonical article iri from route id', () => {
  assert.equal(
    buildArticleIriFromId('01977a30-0000-7000-8000-000000000008'),
    '/api/articles/01977a30-0000-7000-8000-000000000008',
  )
})

test('parseArticleIdFromIri returns uuid from canonical iri', () => {
  assert.equal(
    parseArticleIdFromIri('/api/articles/01977a30-0000-7000-8000-000000000008'),
    '01977a30-0000-7000-8000-000000000008',
  )
})

test('parseArticleIdFromIri ignores non-string values', () => {
  assert.equal(parseArticleIdFromIri(null), null)
  assert.equal(parseArticleIdFromIri(42), null)
  assert.equal(parseArticleIdFromIri({ '@id': '/api/articles/1' }), null)
})

test('isUuidLike accepts canonical uuid values only', () => {
  assert.equal(isUuidLike('01977a30-0000-7000-8000-000000000008'), true)
  assert.equal(isUuidLike('-11'), false)
  assert.equal(isUuidLike('/api/articles/01977a30-0000-7000-8000-000000000008'), false)
})

test('sanitizeArticleCursorPath keeps only uuid cursor paths', () => {
  assert.equal(
    sanitizeArticleCursorPath('/api/articles?id%5Blt%5D=01977a30-0000-7000-8000-000000000008&order%5Bid%5D=desc'),
    '/api/articles?id%5Blt%5D=01977a30-0000-7000-8000-000000000008&order%5Bid%5D=desc',
  )
  assert.equal(
    sanitizeArticleCursorPath('/api/articles?id%5Blt%5D=-11&order%5Bid%5D=desc'),
    undefined,
  )
})

test('createNewArticleFormState stores hidden parent uuid directly', () => {
  const form = createNewArticleFormState(
    'page',
    '01977a30-0000-7000-8000-000000000008',
  )

  assert.equal(form.type, 'page')
  assert.equal(
    form.parent,
    '01977a30-0000-7000-8000-000000000008',
  )
})

test('createNewArticleFormState also accepts legacy parent iri query values', () => {
  const form = createNewArticleFormState(
    'page',
    '/api/articles/01977a30-0000-7000-8000-000000000008',
  )

  assert.equal(form.parent, '01977a30-0000-7000-8000-000000000008')
})

test('createArticleFormState resolves embedded parent object id from its @id', () => {
  const form = createArticleFormState({
    '@id': '/api/articles/child',
    title: 'Child',
    type: 'page',
    parent: {
      '@id': '/api/articles/parent',
      title: 'Parent',
    },
  })

  assert.equal(form.parent, 'parent')
})

test('createArticleFormState prefers the embedded parent object id field over its @id', () => {
  const form = createArticleFormState({
    '@id': '/api/articles/child',
    title: 'Child',
    type: 'page',
    parent: {
      '@id': '/api/articles/parent',
      id: '01977a30-0000-7000-8000-000000000008',
      title: 'Parent',
    },
  })

  assert.equal(form.parent, '01977a30-0000-7000-8000-000000000008')
})
