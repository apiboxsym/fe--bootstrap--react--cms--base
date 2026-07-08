import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'
import {
  getArticleImagesItemsPerPage,
  getUseArticleImagesCursorPagination,
} from '../../../shared/config/siteSettings.ts'
import type { MediaItem } from '../../components/media/mediaTypes'
import {
  buildArticleImageCollectionPath,
  buildArticleImageCreatePayload,
  buildArticleImageCursorCollectionPath,
  buildArticleImagePatchPayload,
  buildArticleImageResourcePath,
  type ArticleImageRecord,
} from './articleImagesApiHelpers'

export type ArticleImageCollectionResponse = {
  member: ArticleImageRecord[]
  totalItems: number
  view?: {
    next?: string
  }
}

const MAX_IMAGE_CURSOR_HOPS = 20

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

export function createArticleImagesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  async function fetchAllCursorPages(
    token: string,
    articleId: string,
  ): Promise<ArticleImageCollectionResponse> {
    const itemsPerPage = getArticleImagesItemsPerPage()
    const member: ArticleImageRecord[] = []
    let totalItems = 0
    let path: string | undefined = buildArticleImageCursorCollectionPath(articleId)
    let hops = 0

    while (path && hops < MAX_IMAGE_CURSOR_HOPS) {
      const response: ArticleImageCollectionResponse = await request(path, {
        token,
        headers: {
          Accept: 'application/ld+json',
        },
      })

      member.push(...response.member)
      totalItems = response.totalItems
      hops += 1
      path = response.member.length >= itemsPerPage ? response.view?.next : undefined
    }

    return { member, totalItems }
  }

  return {
    async getCollection(
      token: string,
      articleId: string,
    ): Promise<ArticleImageCollectionResponse> {
      if (getUseArticleImagesCursorPagination()) {
        return fetchAllCursorPages(token, articleId)
      }

      return request<ArticleImageCollectionResponse>(
        buildArticleImageCollectionPath(articleId),
        {
          token,
          headers: {
            Accept: 'application/ld+json',
          },
        },
      )
    },

    async create(
      token: string,
      articleIri: string,
      item: MediaItem,
    ): Promise<ArticleImageRecord> {
      return request<ArticleImageRecord>('/article_images', {
        method: 'POST',
        token,
        body: buildArticleImageCreatePayload(articleIri, item),
        headers: {
          Accept: 'application/ld+json',
        },
      })
    },

    async update(
      token: string,
      articleImageIri: string,
      item: MediaItem,
    ): Promise<ArticleImageRecord> {
      return request<ArticleImageRecord>(buildArticleImageResourcePath(articleImageIri), {
        method: 'PATCH',
        token,
        body: buildArticleImagePatchPayload(item),
        headers: {
          Accept: 'application/ld+json',
          'Content-Type': 'application/merge-patch+json',
        },
      })
    },

    async remove(token: string, articleImageIri: string): Promise<void> {
      await request<null>(buildArticleImageResourcePath(articleImageIri), {
        method: 'DELETE',
        token,
      })
    },
  }
}
