import { PreviewLink } from '../../components/PreviewLink'
import { formatPublishedDate } from './formatPublishedDate'
import type { ArticleCardSkinProps } from '../types'

/**
 * Same layout as `DefaultCardView`, with the article's `publishedAt` date
 * shown right before the title. The whole card only renders when the
 * article has both a `preview` and a `content` field filled in — with
 * either one missing, nothing renders (no partial/broken-looking card).
 */
export function NewsCardView({
  article,
  imagePath,
  text,
  showMoreLink = true,
  titleHtml,
}: ArticleCardSkinProps) {
  if (!article.preview || !article.content) {
    return null
  }

  const displayText = text !== undefined ? text : article.preview
  const publishedDate = formatPublishedDate(article.publishedAt)

  return (
    <div className="public-card public-preview d-flex flex-column flex-sm-row gap-3 p-3">
      {imagePath ? (
        <PreviewLink article={article} className="public-preview__image-link flex-shrink-0">
          <img src={imagePath} alt={article.title} className="public-preview__image rounded" />
        </PreviewLink>
      ) : null}

      <div className="d-flex flex-column gap-2 min-w-0">
        {publishedDate ? <span className="public-news__date">{publishedDate}</span> : null}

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
