import { PreviewLink } from '../../components/PreviewLink'
import { formatPublishedDate } from './formatPublishedDate'
import type { ArticleDetailSkinProps } from '../types'

/**
 * Same layout as `DefaultDetailView`, with the article's `publishedAt` date
 * shown right before the title. The whole `public-card` body block (date,
 * title, preview, content) only renders when the article has both a
 * `preview` and a `content` field filled in — with either one missing, the
 * body block is omitted entirely (the image, if any, still renders). When
 * shown, the date appears even when `showTitle` is false (e.g. on the
 * article's own detail page, where the title itself is the shared page
 * `<h1>` rather than rendered here).
 */
export function NewsDetailView({
  article,
  mainImagePath,
  onImageClick,
  showPreview,
  showTitle = false,
}: ArticleDetailSkinProps) {
  const hasBody = Boolean(article.preview) && Boolean(article.content)
  const publishedDate = hasBody ? formatPublishedDate(article.publishedAt) : undefined

  return (
    <div className="row g-4">
      {mainImagePath ? (
        <div className="col-12 col-md-5 col-lg-4">
          {onImageClick ? (
            <button
              type="button"
              className="public-content__image-trigger"
              onClick={onImageClick}
            >
              <img src={mainImagePath} alt={article.title} className="public-content__image rounded" />
            </button>
          ) : (
            <PreviewLink article={article} className="public-content__image-trigger">
              <img src={mainImagePath} alt={article.title} className="public-content__image rounded" />
            </PreviewLink>
          )}
        </div>
      ) : null}

      <div className={mainImagePath ? 'col-12 col-md-7 col-lg-8' : 'col-12'}>
        {hasBody ? (
          <div className="public-card p-4 p-lg-5">
            {publishedDate ? (
              <span className="public-news__date mb-2">{publishedDate}</span>
            ) : null}

            {showTitle ? (
              <PreviewLink
                article={article}
                className="public-preview__title h5 d-block mb-3 text-decoration-none"
              >
                {article.title}
              </PreviewLink>
            ) : null}

            {showPreview && article.preview ? (
              <div
                className="public-preview__text mb-3"
                dangerouslySetInnerHTML={{ __html: article.preview }}
              />
            ) : null}

            {article.content ? (
              <div dangerouslySetInnerHTML={{ __html: article.content }} />
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
