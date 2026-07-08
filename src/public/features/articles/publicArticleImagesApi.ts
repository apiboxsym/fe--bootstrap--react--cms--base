import { createHttpClient } from '../../../shared/api/httpClient.ts'
import { getAppEnv } from '../../../shared/config/env.ts'
import {
  getArticleImagesItemsPerPage,
  getUseArticleImagesCursorPagination,
} from '../../../shared/config/siteSettings.ts'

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

function largestVariantPath(image: PublicArticleImageRecord | undefined): string | undefined {
  const variants = Object.values(image?.images ?? {}).filter(
    (variant): variant is PublicImageVariant & { path: string } => Boolean(variant.path),
  )

  if (variants.length === 0) {
    return undefined
  }

  return [...variants].sort((a, b) => b.width * b.height - a.width * a.height)[0].path
}

/**
 * A detail-page hero image is only shown when an image is explicitly flagged
 * `isMain` — unlike `pickPreviewImagePath`, there is no fallback to the first
 * image, so an article without a chosen main image renders no hero/gallery.
 */
export function pickMainImage(images: PublicArticleImageRecord[]): PublicArticleImageRecord | undefined {
  return images.find((image) => image.isMain === true)
}

export function pickMainImagePath(images: PublicArticleImageRecord[]): string | undefined {
  return largestVariantPath(pickMainImage(images))
}

export type GallerySlide = { src: string; alt?: string }

export function buildGallerySlides(images: PublicArticleImageRecord[]): GallerySlide[] {
  const slides: GallerySlide[] = []

  for (const image of images) {
    const src = largestVariantPath(image)
    if (src) {
      slides.push({ src, alt: image.description ?? undefined })
    }
  }

  return slides
}

function buildPositionModePath(articleId: string): string {
  const params = new URLSearchParams()
  params.set('article.id', articleId)
  params.set('order[position]', 'asc')
  params.set('itemsPerPage', String(getArticleImagesItemsPerPage()))

  return `/article_images?${params.toString()}`
}

function buildCursorModePath(articleId: string): string {
  const params = new URLSearchParams()
  params.set('article.id', articleId)
  params.set('order[id]', 'desc')
  params.set('itemsPerPage', String(getArticleImagesItemsPerPage()))

  return `/article_images?${params.toString()}`
}

export function createPublicArticleImagesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  async function fetchAllCursorPages(articleId: string): Promise<PublicArticleImageRecord[]> {
    const itemsPerPage = getArticleImagesItemsPerPage()
    const images: PublicArticleImageRecord[] = []
    let path: string | undefined = buildCursorModePath(articleId)
    let hops = 0

    while (path && hops < MAX_IMAGE_CURSOR_HOPS) {
      const response: ArticleImageCollectionResponse = await request(path, {
        headers: {
          Accept: 'application/ld+json',
        },
      })

      images.push(...response.member)
      hops += 1
      path = response.member.length >= itemsPerPage ? response.view?.next : undefined
    }

    return images
  }

  return {
    async getArticleImages(articleId: string): Promise<PublicArticleImageRecord[]> {
      if (getUseArticleImagesCursorPagination()) {
        return fetchAllCursorPages(articleId)
      }

      const response: ArticleImageCollectionResponse = await request(
        buildPositionModePath(articleId),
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
