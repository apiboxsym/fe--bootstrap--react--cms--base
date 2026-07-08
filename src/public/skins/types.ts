import type { ComponentType } from 'react'
import type { PublicArticleRecord } from '../features/articles/publicArticlesApi'
import type { ArticleSkinMeta } from '../../shared/config/articleSkins'

export type { ArticleSkinType, ArticleSkinMeta } from '../../shared/config/articleSkins'

/**
 * The full-body view used wherever an article is rendered "in place"
 * (its own detail page, or the home page's `showContentOnHome` block).
 * Not used for `external_url` articles — they never have a detail page.
 */
export type ArticleDetailSkinProps = {
  article: PublicArticleRecord
  mainImagePath?: string
  /** Opens the caller-owned lightbox. Omitted means the image links away instead (e.g. embedded on the home page). */
  onImageClick?: () => void
  /** Pre-computed by the caller: section preview shows whenever present, page preview is gated by the `showPagePreview` setting. */
  showPreview: boolean
  /** True when there is no separate page `<h1>` for this article in the current context (e.g. embedded on the home page). */
  showTitle?: boolean
}

/** The compact card used in listings: home preview blocks, section children, search results. */
export type ArticleCardSkinProps = {
  article: PublicArticleRecord
  imagePath?: string
  /** Overrides which HTML text is shown; defaults to `article.preview` when omitted. */
  text?: string | null
  /** Hide the "more ..." link — e.g. when `text` already shows the full `content` field. */
  showMoreLink?: boolean
  /** Overrides the title with pre-escaped HTML (e.g. a search-match badge inline); defaults to plain `article.title`. */
  titleHtml?: string
}

export type ArticleSkinModule = {
  meta: ArticleSkinMeta
  DetailView?: ComponentType<ArticleDetailSkinProps>
  CardView: ComponentType<ArticleCardSkinProps>
}
