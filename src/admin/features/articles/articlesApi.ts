import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'

export type ArticleType = 'page' | 'section' | 'external_url'

export type ArticleRecord = {
  '@id': string
  id?: string
  title: string
  slug?: string | null
  type?: ArticleType | null
  parent?: string | null
  publicationStatus?: number | null
  status?: number | null
  position?: number | null
  publishedAt?: string | null
  updatedAt?: string | null
}

export type ArticleCollectionResponse = {
  member: ArticleRecord[]
  totalItems: number
}

export type ArticleFilters = {
  title?: string
  type?: string
  parentId?: string
  status?: string
  publicationStatus?: string
  page?: number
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

function appendFilter(
  params: URLSearchParams,
  key: keyof ArticleFilters,
  value: string | number | undefined,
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

export function createArticlesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getCollection(
      token: string,
      filters: ArticleFilters = {},
    ): Promise<ArticleCollectionResponse> {
      const params = new URLSearchParams()

      appendFilter(params, 'title', filters.title)
      appendFilter(params, 'type', filters.type)
      appendFilter(params, 'parentId', filters.parentId)
      appendFilter(params, 'status', filters.status)
      appendFilter(params, 'publicationStatus', filters.publicationStatus)
      appendFilter(params, 'page', filters.page)
      params.set('order[position]', 'asc')

      const query = params.toString()

      return request<ArticleCollectionResponse>(
        `/articles${query ? `?${query}` : ''}`,
        {
          token,
          headers: {
            Accept: 'application/ld+json',
          },
        },
      )
    },
  }
}
