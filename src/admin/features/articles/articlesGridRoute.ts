import {
  readStoredArticlesGridContext,
  type StoredArticlesGridContext,
} from './articlesGridStorage'

export type ArticlesGridNavigationState = {
  notice?: string
  restoreGridContext?: boolean
}

export function buildArticlesGridFallbackPath(): string {
  return '/articles'
}

export function buildStoredArticlesGridPath(
  context: Pick<StoredArticlesGridContext, 'pathname' | 'search'>,
): string {
  return `${context.pathname}${context.search}`
}

export function readRestorableArticlesGridPath(): string {
  const storedContext = readStoredArticlesGridContext()

  if (!storedContext) {
    return buildArticlesGridFallbackPath()
  }

  return buildStoredArticlesGridPath(storedContext)
}
