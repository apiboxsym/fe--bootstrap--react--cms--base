import { createHttpClient } from '../../../shared/api/httpClient.ts'
import { getAppEnv } from '../../../shared/config/env.ts'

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

/**
 * Picks the main image's smallest available variant path, suitable for a
 * compact preview card. Falls back to the first image when none is flagged
 * `isMain`, and returns `undefined` when there is no usable variant.
 */
export function pickPreviewImagePath(images: PublicArticleImageRecord[]): string | undefined {
  const main = images.find((image) => image.isMain) ?? images[0]

  const variants = Object.values(main?.images ?? {}).filter(
    (variant): variant is PublicImageVariant & { path: string } => Boolean(variant.path),
  )

  if (variants.length === 0) {
    return undefined
  }

  return [...variants].sort((a, b) => a.width * a.height - b.width * b.height)[0].path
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
