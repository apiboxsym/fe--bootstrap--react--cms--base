import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'
import type { MediaItem } from '../../components/media/mediaTypes'
import {
  buildArticleImageCollectionPath,
  buildArticleImageCreatePayload,
  buildArticleImagePatchPayload,
  buildArticleImageResourcePath,
  type ArticleImageRecord,
} from './articleImagesApiHelpers'

export type ArticleImageCollectionResponse = {
  member: ArticleImageRecord[]
  totalItems: number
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

export function createArticleImagesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getCollection(
      token: string,
      articleId: string,
    ): Promise<ArticleImageCollectionResponse> {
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
