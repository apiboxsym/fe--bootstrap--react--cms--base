import { getArticlesItemsPerPage } from '../../../shared/config/siteSettings.ts'

export type ArticleFilters = {
  title?: string
  type?: string
  parentId?: string
  isRoot?: boolean
  status?: string
  publicationStatus?: string
}

export type ArticleListingMode = 'cursor' | 'position'

export type ArticleUpsertPayload = {
  title: string
  preview?: string
  content?: string
  publishedAt?: string | null
  type: 'page' | 'section' | 'external_url'
  parent?: string | null
  slug?: string
  url?: string
  showPreviewOnHome?: boolean
  showContentOnHome?: boolean
  showInHorizontalMenu?: boolean
  showInVerticalMenu?: boolean
  showInFooterMenu?: boolean
  metaTitle?: string
  metaDescription?: string
  skin?: { name: string } | null
  publicationStatus?: number
  status?: number
  deletedAt?: string | null
}

function appendFilter(
  params: URLSearchParams,
  key: keyof ArticleFilters,
  value: string | number | boolean | undefined,
) {
  if (value === undefined) {
    return
  }

  const normalized = String(value).trim()
  if (!normalized) {
    return
  }

  params.set(key, normalized)
}

export function buildArticleCollectionPath(
  filters: ArticleFilters = {},
  mode: ArticleListingMode = 'cursor',
): string {
  const params = new URLSearchParams()

  appendFilter(params, 'title', filters.title)
  appendFilter(params, 'type', filters.type)
  appendFilter(params, 'parentId', filters.parentId)
  appendFilter(params, 'isRoot', filters.isRoot)
  appendFilter(params, 'status', filters.status)
  appendFilter(params, 'publicationStatus', filters.publicationStatus)
  params.set(
    mode === 'position' ? 'order[position]' : 'order[id]',
    mode === 'position' ? 'asc' : 'desc',
  )
  params.set('itemsPerPage', String(getArticlesItemsPerPage()))

  const query = params.toString()

  return `/articles${query ? `?${query}` : ''}`
}

export function buildArticleMovePath(articleIri: string): string {
  const normalizedIri = articleIri.replace(/\/+$/, '')
  return `${normalizedIri}/move`
}

export function buildArticleIriFromId(articleId: string): string {
  return `/api/articles/${articleId.replace(/^\/+|\/+$/g, '')}`
}

export function parseArticleIdFromIri(articleIri?: unknown): string | null {
  if (typeof articleIri !== 'string' || !articleIri) {
    return null
  }

  const match = articleIri.match(/\/api\/articles\/([^/]+)\/?$/)
  return match?.[1] ?? null
}

export function isUuidLike(value?: unknown): value is string {
  if (typeof value !== 'string') {
    return false
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  )
}

export function sanitizeArticleCursorPath(nextPath?: string): string | undefined {
  if (!nextPath) {
    return undefined
  }

  const candidate = nextPath.trim()
  if (!candidate) {
    return undefined
  }

  const url = candidate.startsWith('http://') || candidate.startsWith('https://')
    ? new URL(candidate)
    : new URL(candidate, 'http://localhost')

  const ltCursor = url.searchParams.get('id[lt]')
  const gtCursor = url.searchParams.get('id[gt]')

  if ((ltCursor && !isUuidLike(ltCursor)) || (gtCursor && !isUuidLike(gtCursor))) {
    return undefined
  }

  return candidate
}

export function buildArticleResourcePath(articleIri: string): string {
  return articleIri.replace(/\/+$/, '')
}

function normalizeOptionalText(value: string | undefined): string | undefined {
  const normalized = value?.trim()
  return normalized ? normalized : undefined
}

function normalizeNullableDate(value: string | undefined): string | null | undefined {
  if (value === undefined) {
    return undefined
  }

  const normalized = value.trim()
  return normalized ? normalized : null
}

function normalizeNullableParent(value: string | undefined): string | null | undefined {
  if (value === undefined) {
    return undefined
  }

  const normalized = value.trim()
  return normalized ? normalized : null
}

export function normalizeArticleUpsertPayload(
  payload: ArticleUpsertPayload,
): ArticleUpsertPayload {
  return {
    title: payload.title.trim(),
    preview: normalizeOptionalText(payload.preview),
    content: normalizeOptionalText(payload.content),
    publishedAt: normalizeNullableDate(payload.publishedAt ?? undefined),
    type: payload.type,
    parent: normalizeNullableParent(payload.parent ?? undefined),
    slug: payload.slug !== undefined ? payload.slug.trim() : undefined,
    url: normalizeOptionalText(payload.url),
    showPreviewOnHome: payload.showPreviewOnHome ?? false,
    showContentOnHome: payload.showContentOnHome ?? false,
    showInHorizontalMenu: payload.showInHorizontalMenu ?? false,
    showInVerticalMenu: payload.showInVerticalMenu ?? false,
    showInFooterMenu: payload.showInFooterMenu ?? false,
    metaTitle: normalizeOptionalText(payload.metaTitle),
    metaDescription: normalizeOptionalText(payload.metaDescription),
    skin: payload.skin ?? null,
    publicationStatus: payload.publicationStatus,
    status: payload.status,
    deletedAt: normalizeNullableDate(payload.deletedAt ?? undefined),
  }
}
