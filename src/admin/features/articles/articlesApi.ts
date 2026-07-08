import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'
import {
  buildArticleCollectionPath,
  buildArticleMovePath,
  buildArticleResourcePath,
  normalizeArticleUpsertPayload,
  type ArticleFilters,
  type ArticleListingMode,
  type ArticleUpsertPayload,
} from './articlesApiHelpers'

export type ArticleType = 'page' | 'section' | 'external_url'

export type ArticleRecord = {
  '@id': string
  id?: string
  title: string
  parentChain?: Array<{
    id: string
    slug?: string | null
    title: string
  }> | null
  preview?: string | null
  content?: string | null
  slug?: string | null
  type?: ArticleType | null
  parent?: string | ArticleRecord | null
  url?: string | null
  showPreviewOnHome?: boolean | null
  showContentOnHome?: boolean | null
  showInHorizontalMenu?: boolean | null
  showInVerticalMenu?: boolean | null
  showInFooterMenu?: boolean | null
  metaTitle?: string | null
  metaDescription?: string | null
  skin?: { name: string } | null
  publicationStatus?: number | null
  status?: number | null
  position?: number | null
  publishedAt?: string | null
  deletedAt?: string | null
  updatedAt?: string | null
}

export type ArticleCollectionResponse = {
  member: ArticleRecord[]
  totalItems: number
  view?: {
    '@id'?: string
    first?: string
    last?: string
    next?: string
    previous?: string
  }
}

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
export function createArticlesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getCollection(
      token: string,
      filters: ArticleFilters = {},
      nextPath?: string,
      mode: ArticleListingMode = 'cursor',
    ): Promise<ArticleCollectionResponse> {
      if (nextPath) {
        return request<ArticleCollectionResponse>(nextPath, {
          token,
          headers: {
            Accept: 'application/ld+json',
          },
        })
      }

      return request<ArticleCollectionResponse>(buildArticleCollectionPath(filters, mode), {
        token,
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async move(
      token: string,
      articleIri: string,
      direction: 'up' | 'down',
    ): Promise<void> {
      await request<null>(buildArticleMovePath(articleIri), {
        method: 'POST',
        token,
        body: {
          direction,
        },
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async getOne(token: string, articleId: string): Promise<ArticleRecord> {
      return request<ArticleRecord>(`/articles/${articleId}`, {
        token,
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async create(
      token: string,
      payload: ArticleUpsertPayload,
    ): Promise<ArticleRecord> {
      return request<ArticleRecord>('/articles', {
        method: 'POST',
        token,
        body: normalizeArticleUpsertPayload(payload),
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async update(
      token: string,
      articleIri: string,
      payload: ArticleUpsertPayload,
    ): Promise<ArticleRecord> {
      return request<ArticleRecord>(buildArticleResourcePath(articleIri), {
        method: 'PATCH',
        token,
        body: normalizeArticleUpsertPayload(payload),
        headers: {
          Accept: 'application/ld+json',
          'Content-Type': 'application/merge-patch+json',
        },
      })
    },

    async patch(
      token: string,
      articleIri: string,
      payload: Record<string, unknown>,
    ): Promise<ArticleRecord> {
      return request<ArticleRecord>(buildArticleResourcePath(articleIri), {
        method: 'PATCH',
        token,
        body: payload,
        headers: {
          Accept: 'application/ld+json',
          'Content-Type': 'application/merge-patch+json',
        },
      })
    },
  }
}
