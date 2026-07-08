import { createHttpClient } from '../../../shared/api/httpClient.ts'
import { getAppEnv } from '../../../shared/config/env.ts'
import { getArticlesItemsPerPage } from '../../../shared/config/siteSettings.ts'

export type PublicArticleParentChainItem = {
  id: string
  slug: string
  title: string
}

export type PublicArticleRecord = {
  '@id': string
  id?: string
  title: string
  slug?: string | null
  type?: 'page' | 'section' | 'external_url' | null
  url?: string | null
  parent?: string | PublicArticleRecord | null
  parentChain?: PublicArticleParentChainItem[] | null
  isRoot?: boolean | null
  position?: number | null
  publishedAt?: string | null
  preview?: string | null
  content?: string | null
  metaTitle?: string | null
  metaDescription?: string | null
  showInHorizontalMenu?: boolean | null
  showInVerticalMenu?: boolean | null
  showInFooterMenu?: boolean | null
  showPreviewOnHome?: boolean | null
  showContentOnHome?: boolean | null
  skin?: { name: string } | null
}

type ArticleCollectionResponse = {
  member: PublicArticleRecord[]
  totalItems: number
  view?: {
    next?: string
  }
}

const MAX_PAGE_HOPS = 20

function buildApiBaseUrl(): string {
  const env = getAppEnv()

  if (env.apiBaseUrl) {
    return env.apiBaseUrl
  }

  if (env.backendBaseUrl) {
    return `${env.backendBaseUrl.replace(/\/+$/, '')}/api`
  }

  return '/api'
}

export function buildArticleChildrenPath(parentId: string): string {
  return `/articles?parentId=${encodeURIComponent(parentId)}&status=2&order[id]=desc&itemsPerPage=${getArticlesItemsPerPage()}`
}

export function buildArticleSearchPath(query: string): string {
  return `/articles?search=${encodeURIComponent(query)}&status=2&order[id]=desc&itemsPerPage=${getArticlesItemsPerPage()}`
}

function isPublishedNow(article: PublicArticleRecord): boolean {
  if (!article.publishedAt) {
    return true
  }

  return new Date(article.publishedAt).getTime() <= Date.now()
}

function deduplicateById(articles: PublicArticleRecord[]): PublicArticleRecord[] {
  const seen = new Set<string>()
  const unique: PublicArticleRecord[] = []

  for (const article of articles) {
    const id = article.id ?? article['@id']
    if (seen.has(id)) {
      continue
    }

    seen.add(id)
    unique.push(article)
  }

  return unique
}

export function createPublicArticlesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getPublishedArticles(): Promise<PublicArticleRecord[]> {
      const articles: PublicArticleRecord[] = []
      // `order[id]=desc` is the only sort order the backend's `id[lt]`/`id[gt]`
      // cursor pagination is valid for — following `view.next` while sorting
      // by another field (e.g. `position`) can return overlapping pages,
      // since `id` and `position` don't correlate. Display order by
      // `position` is applied client-side in `buildMenuTree` instead.
      const itemsPerPage = getArticlesItemsPerPage()
      let path: string | undefined = `/articles?status=2&order[id]=desc&itemsPerPage=${itemsPerPage}`
      let hops = 0

      while (path && hops < MAX_PAGE_HOPS) {
        const response: ArticleCollectionResponse = await request(path, {
          headers: {
            Accept: 'application/ld+json',
          },
        })

        articles.push(...response.member)
        hops += 1

        // Fewer records than requested means there is nothing further,
        // regardless of what `view.next` says — the cursor pagination
        // contract can return a trailing link that no longer resolves to
        // real data past the end.
        path = response.member.length >= itemsPerPage ? response.view?.next : undefined
      }

      return deduplicateById(articles).filter(isPublishedNow)
    },

    /**
     * Fetches one cursor page of a section's direct children (`parentId`
     * filter), for manual "load more" pagination — unlike `getPublishedArticles`,
     * this does not auto-follow `view.next` internally. Pass the previous
     * call's `nextPath` back in to fetch the following page.
     */
    async getArticleChildren(
      parentId: string,
      cursorPath?: string,
    ): Promise<{ articles: PublicArticleRecord[]; nextPath?: string }> {
      const path = cursorPath ?? buildArticleChildrenPath(parentId)

      const response: ArticleCollectionResponse = await request(path, {
        headers: {
          Accept: 'application/ld+json',
        },
      })

      return {
        articles: response.member.filter(isPublishedNow),
        nextPath:
          response.member.length >= getArticlesItemsPerPage() ? response.view?.next : undefined,
      }
    },

    /**
     * Fetches one cursor page of free-text search results (`search` filter,
     * matching `title`/`preview`/`content`), for manual "load more"
     * pagination — same shape/rules as `getArticleChildren`. Pass the
     * previous call's `nextPath` back in to fetch the following page.
     */
    async searchArticles(
      query: string,
      cursorPath?: string,
    ): Promise<{ articles: PublicArticleRecord[]; nextPath?: string; totalItems: number }> {
      const path = cursorPath ?? buildArticleSearchPath(query)

      const response: ArticleCollectionResponse = await request(path, {
        headers: {
          Accept: 'application/ld+json',
        },
      })

      return {
        articles: response.member.filter(isPublishedNow),
        nextPath:
          response.member.length >= getArticlesItemsPerPage() ? response.view?.next : undefined,
        totalItems: response.totalItems,
      }
    },

    async getArticleBySlug(slug: string): Promise<PublicArticleRecord | null> {
      const response: ArticleCollectionResponse = await request(
        `/articles?slug=${encodeURIComponent(slug)}&status=2`,
        {
          headers: {
            Accept: 'application/ld+json',
          },
        },
      )

      const match = response.member.find(isPublishedNow)
      return match ?? null
    },
  }
}
