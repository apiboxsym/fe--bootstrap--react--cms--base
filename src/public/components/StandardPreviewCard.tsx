import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { buildArticleHref } from '../features/articles/publicMenuHelpers'
import type { PublicArticleRecord } from '../features/articles/publicArticlesApi'

export function PreviewLink({
  article,
  className,
  children,
}: {
  article: PublicArticleRecord
  className?: string
  children: ReactNode
}) {
  const href = buildArticleHref(article)
  const isExternal = article.type === 'external_url' && Boolean(article.url)

  if (isExternal) {
    return (
      <a href={href} title={article.title} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    )
  }

  return (
    <Link to={href} title={article.title} className={className}>
      {children}
    </Link>
  )
}

export function StandardPreviewCard({
  article,
  imagePath,
  text,
  showMoreLink = true,
  titleHtml,
}: {
  article: PublicArticleRecord
  imagePath?: string
  /** Overrides which HTML text is shown; defaults to `article.preview` when omitted. */
  text?: string | null
  /** Hide the "more ..." link — e.g. when `text` already shows the full `content` field. */
  showMoreLink?: boolean
  /** Overrides the title with pre-escaped HTML (e.g. a search-match badge inline); defaults to plain `article.title`. */
  titleHtml?: string
}) {
  const displayText = text !== undefined ? text : article.preview

  return (
    <div className="public-card public-preview d-flex flex-column flex-sm-row gap-3 p-3">
      {imagePath ? (
        <PreviewLink article={article} className="public-preview__image-link flex-shrink-0">
          <img src={imagePath} alt={article.title} className="public-preview__image rounded" />
        </PreviewLink>
      ) : null}

      <div className="d-flex flex-column gap-2 min-w-0">
        <PreviewLink article={article} className="public-preview__title h5 mb-0 text-decoration-none">
          {titleHtml ? <span dangerouslySetInnerHTML={{ __html: titleHtml }} /> : article.title}
        </PreviewLink>

        {displayText ? (
          <div className="public-preview__text" dangerouslySetInnerHTML={{ __html: displayText }} />
        ) : null}

        {showMoreLink ? (
          <PreviewLink article={article} className="public-preview__more">
            more ...
          </PreviewLink>
        ) : null}
      </div>
    </div>
  )
}
