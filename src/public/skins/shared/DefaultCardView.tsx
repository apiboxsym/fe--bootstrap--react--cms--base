import { PreviewLink } from '../../components/PreviewLink'
import type { ArticleCardSkinProps } from '../types'

/**
 * The original, unchanged compact card layout (formerly `StandardPreviewCard`).
 * Shared by the `section`/`page`/`external_url` `default` skins — identical
 * markup across all three today (see `tasks/article-skins-spec.md`).
 */
export function DefaultCardView({
  article,
  imagePath,
  text,
  showMoreLink = true,
  titleHtml,
}: ArticleCardSkinProps) {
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
