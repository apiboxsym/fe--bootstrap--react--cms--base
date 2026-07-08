import type { ArticleListingMode } from './articlesApiHelpers'

const ARTICLES_GRID_CONTEXT_KEY = 'cms-admin-articles-grid-context'

export type ArticleGridFilters = {
  title: string
  type: string
  status: string
  publishedAfter: string
  publishedBefore: string
}

export type StoredArticlesGridContext = {
  pathname: string
  search: string
  listingMode: ArticleListingMode
  filters: ArticleGridFilters
}

function isArticleGridFilters(value: unknown): value is ArticleGridFilters {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>
  return typeof candidate.title === 'string' &&
    typeof candidate.type === 'string' &&
    typeof candidate.status === 'string' &&
    typeof candidate.publishedAfter === 'string' &&
    typeof candidate.publishedBefore === 'string'
}

function isStoredArticlesGridContext(value: unknown): value is StoredArticlesGridContext {
  if (!value || typeof value !== 'object') {
    return false
  }

  const candidate = value as Record<string, unknown>

  return typeof candidate.pathname === 'string' &&
    candidate.pathname.startsWith('/articles') &&
    typeof candidate.search === 'string' &&
    (candidate.listingMode === 'cursor' || candidate.listingMode === 'position') &&
    isArticleGridFilters(candidate.filters)
}

export function readStoredArticlesGridContext(): StoredArticlesGridContext | null {
  if (typeof window === 'undefined') {
    return null
  }

  const rawValue = window.localStorage.getItem(ARTICLES_GRID_CONTEXT_KEY)

  if (!rawValue) {
    return null
  }

  try {
    const parsed = JSON.parse(rawValue) as unknown

    if (!isStoredArticlesGridContext(parsed)) {
      window.localStorage.removeItem(ARTICLES_GRID_CONTEXT_KEY)
      return null
    }

    return parsed
  } catch {
    window.localStorage.removeItem(ARTICLES_GRID_CONTEXT_KEY)
    return null
  }
}

export function writeStoredArticlesGridContext(context: StoredArticlesGridContext) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(ARTICLES_GRID_CONTEXT_KEY, JSON.stringify(context))
}
