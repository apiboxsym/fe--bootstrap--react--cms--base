import type { ImageVariant, MediaItem } from '../../components/media/mediaTypes'
import { getArticleImagesItemsPerPage } from '../../../shared/config/siteSettings.ts'

function parseArticleImageIdFromIri(articleImageIri?: unknown): string | null {
  if (typeof articleImageIri !== 'string' || !articleImageIri) {
    return null
  }

  const match = articleImageIri.match(/\/api\/article_images\/([^/]+)\/?$/)
  return match?.[1] ?? null
}

export type ArticleImageRecord = {
  '@id': string
  id?: string
  article?: string
  position?: number | null
  isMain?: boolean | null
  description?: string | null
  filename?: string | null
  images?: Record<string, ImageVariant>
}

export type ArticleImageCreatePayload = {
  article: string
  position: number
  isMain: boolean
  description: string
  filename: string
  images: Record<string, ImageVariant>
}

export type ArticleImagePatchPayload = {
  description: string
  isMain: boolean
  position: number
}

export function buildArticleImageCollectionPath(articleId: string): string {
  const params = new URLSearchParams()
  params.set('article.id', articleId)
  params.set('order[position]', 'asc')
  params.set('itemsPerPage', String(getArticleImagesItemsPerPage()))

  return `/article_images?${params.toString()}`
}

export function buildArticleImageCursorCollectionPath(articleId: string): string {
  const params = new URLSearchParams()
  params.set('article.id', articleId)
  params.set('order[id]', 'desc')
  params.set('itemsPerPage', String(getArticleImagesItemsPerPage()))

  return `/article_images?${params.toString()}`
}

export function buildArticleImageResourcePath(articleImageIri: string): string {
  return articleImageIri.replace(/\/+$/, '')
}

export function buildArticleImageIriFromId(articleImageId: string): string {
  return `/api/article_images/${articleImageId.replace(/^\/+|\/+$/g, '')}`
}

export function mapArticleImageRecordToMediaItem(record: ArticleImageRecord): MediaItem {
  const id = record.id ?? parseArticleImageIdFromIri(record['@id']) ?? undefined

  return {
    id,
    clientId: id ?? record['@id'],
    status: 'existing',
    position: record.position ?? 0,
    isMain: record.isMain ?? false,
    description: record.description ?? '',
    filename: record.filename ?? '',
    images: record.images ?? {},
  }
}

export function buildArticleImageCreatePayload(
  articleIri: string,
  item: MediaItem,
): ArticleImageCreatePayload {
  return {
    article: articleIri,
    position: item.position,
    isMain: item.isMain,
    description: item.description,
    filename: item.filename,
    images: item.images,
  }
}

export function buildArticleImagePatchPayload(item: MediaItem): ArticleImagePatchPayload {
  return {
    description: item.description,
    isMain: item.isMain,
    position: item.position,
  }
}
