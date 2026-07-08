import { PreviewLink } from '../../components/PreviewLink'
import type { ArticleDetailSkinProps } from '../types'

/**
 * The original, unchanged detail-body layout: image left, title/preview/content
 * card right. Shared by the `section`/`page` `default` skins — both catalogs
 * point at this same implementation since there is no visual difference
 * between them today (see `tasks/article-skins-spec.md`).
 */
export function DefaultDetailView({
  article,
  mainImagePath,
  onImageClick,
  showPreview,
  showTitle = false,
}: ArticleDetailSkinProps) {
  const hasBody = showTitle || showPreview || Boolean(article.content)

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
