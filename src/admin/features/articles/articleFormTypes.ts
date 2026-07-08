import type { ArticleRecord, ArticleType } from './articlesApi'
import type { ArticleUpsertPayload } from './articlesApiHelpers'
import type { MediaItem } from '../../components/media/mediaTypes'

function buildParentIriFromId(articleId: string): string {
  return `/api/articles/${articleId.replace(/^\/+|\/+$/g, '')}`
}

function parseParentIdFromIri(articleIri?: unknown): string | null {
  if (typeof articleIri !== 'string' || !articleIri) {
    return null
  }

  const match = articleIri.match(/\/api\/articles\/([^/]+)\/?$/)
  return match?.[1] ?? null
}

function resolveParentId(parent: ArticleRecord['parent']): string {
  if (!parent) {
    return ''
  }

  if (typeof parent === 'string') {
    return parseParentIdFromIri(parent) ?? ''
  }

  return parent.id ?? parseParentIdFromIri(parent['@id']) ?? ''
}

export const articleStatusOptions = [
  { value: '1', label: 'New' },
  { value: '2', label: 'Active' },
  { value: '3', label: 'In review' },
]

export type ArticleFormState = {
  articleIri?: string
  title: string
  preview: string
  content: string
  publishedAt: string
  type: ArticleType
  parent: string
  slug: string
  url: string
  showPreviewOnHome: boolean
  showContentOnHome: boolean
  showInHorizontalMenu: boolean
  showInVerticalMenu: boolean
  showInFooterMenu: boolean
  metaTitle: string
  metaDescription: string
  /** Skin key (empty string = no skin set / falls back to the `default` skin). */
  skin: string
  publicationStatus: string
  status: string
  deletedAt: string
  /**
   * Local-only gallery state. The backend `Article` resource does not expose
   * a media/images field yet (verified against docs.jsonld), so this is never
   * sent through `toArticleUpsertPayload` and does not persist across reloads.
   */
  images?: MediaItem[]
}

export const emptyArticleFormState: ArticleFormState = {
  articleIri: undefined,
  title: '',
  preview: '',
  content: '',
  publishedAt: '',
  type: 'page',
  parent: '',
  slug: '',
  url: '',
  showPreviewOnHome: false,
  showContentOnHome: false,
  showInHorizontalMenu: false,
  showInVerticalMenu: false,
  showInFooterMenu: false,
  metaTitle: '',
  metaDescription: '',
  skin: '',
  publicationStatus: '1',
  status: '1',
  deletedAt: '',
  images: [],
}

export function createArticleFormState(article?: ArticleRecord): ArticleFormState {
  if (!article) {
    return { ...emptyArticleFormState }
  }

  return {
    articleIri: article['@id'],
    title: article.title ?? '',
    preview: article.preview ?? '',
    content: article.content ?? '',
    publishedAt: article.publishedAt ?? '',
    type: article.type ?? 'page',
    parent: resolveParentId(article.parent),
    slug: article.slug ?? '',
    url: article.url ?? '',
    showPreviewOnHome: article.showPreviewOnHome ?? false,
    showContentOnHome: article.showContentOnHome ?? false,
    showInHorizontalMenu: article.showInHorizontalMenu ?? false,
    showInVerticalMenu: article.showInVerticalMenu ?? false,
    showInFooterMenu: article.showInFooterMenu ?? false,
    metaTitle: article.metaTitle ?? '',
    metaDescription: article.metaDescription ?? '',
    skin: article.skin?.name ?? '',
    publicationStatus: String(article.publicationStatus ?? 1),
    status: String(article.status ?? 2),
    deletedAt: article.deletedAt ?? '',
    images: [],
  }
}

export function createNewArticleFormState(
  type: ArticleType,
  parentId?: string | null,
): ArticleFormState {
  const normalizedParentId =
    parseParentIdFromIri(parentId) ??
    (typeof parentId === 'string' ? parentId : '')

  return {
    ...emptyArticleFormState,
    type,
    parent: normalizedParentId,
  }
}

export function toArticleUpsertPayload(
  form: ArticleFormState,
): ArticleUpsertPayload {
  return {
    title: form.title,
    preview: form.preview,
    content: form.content,
    publishedAt: form.publishedAt,
    type: form.type,
    parent: form.parent.trim() ? buildParentIriFromId(form.parent) : '',
    slug: form.slug,
    url: form.url,
    showPreviewOnHome: form.showPreviewOnHome,
    showContentOnHome: form.showContentOnHome,
    showInHorizontalMenu: form.showInHorizontalMenu,
    showInVerticalMenu: form.showInVerticalMenu,
    showInFooterMenu: form.showInFooterMenu,
    metaTitle: form.metaTitle,
    metaDescription: form.metaDescription,
    skin: form.skin.trim() ? { name: form.skin.trim() } : null,
    publicationStatus: Number(form.publicationStatus),
    status: Number(form.status),
    deletedAt: form.deletedAt,
  }
}

export function buildSoftDeleteFormState(
  form: ArticleFormState,
  deletedAt: string,
): ArticleFormState {
  return {
    ...form,
    status: '4',
    deletedAt,
  }
}

export function buildRestoreFormState(form: ArticleFormState): ArticleFormState {
  return {
    ...form,
    status: '2',
    deletedAt: '',
  }
}

export function validateArticleFormState(
  form: ArticleFormState,
  articles: ArticleRecord[],
): string | null {
  if (!form.title.trim()) {
    return 'Title is required.'
  }

  if (!form.parent.trim() && form.type !== 'section') {
    return 'Root articles must use type `section`.'
  }

  if (form.type === 'external_url' && !form.url.trim()) {
    return 'External URL articles require the `url` field.'
  }

  if (form.parent.trim()) {
    const parentArticle = articles.find((article) => {
      const articleId = article.id ?? parseParentIdFromIri(article['@id'])
      return articleId === form.parent.trim()
    })

    if (parentArticle && parentArticle.type && parentArticle.type !== 'section') {
      return 'Selected parent must be a section.'
    }
  }

  return null
}
