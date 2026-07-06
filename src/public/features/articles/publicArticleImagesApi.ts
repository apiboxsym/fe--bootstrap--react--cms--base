import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'

export type PublicImageVariant = {
  width: number
  height: number
  mimeType: string
  path?: string
}

export type PublicArticleImageRecord = {
  '@id': string
  id?: string
  position?: number | null
  isMain?: boolean | null
  description?: string | null
  filename?: string | null
  images?: Record<string, PublicImageVariant>
}

type ArticleImageCollectionResponse = {
  member: PublicArticleImageRecord[]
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

export function createPublicArticleImagesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getArticleImages(articleId: string): Promise<PublicArticleImageRecord[]> {
      const params = new URLSearchParams()
      params.set('article.id', articleId)
      params.set('order[position]', 'asc')

      const response: ArticleImageCollectionResponse = await request(
        `/article_images?${params.toString()}`,
        {
          headers: {
            Accept: 'application/ld+json',
          },
        },
      )

      return response.member
    },
  }
}
