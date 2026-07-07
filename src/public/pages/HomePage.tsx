import { useEffect, useMemo, useState } from 'react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { LoadingModal } from '../components/LoadingModal'
import { PreviewLink, StandardPreviewCard } from '../components/StandardPreviewCard'
import { setMetaDescription } from '../utils/pageMeta'
import {
  createPublicArticlesApi,
} from '../features/articles/publicArticlesApi'
import {
  createPublicArticleImagesApi,
  pickPreviewImagePath,
} from '../features/articles/publicArticleImagesApi'
import {
  buildHomeContentItems,
  buildHomePreviewItems,
  resolveArticleId,
  type HomePreviewItem,
} from '../features/articles/publicMenuHelpers'
import {
  getHomeMetaDescription,
  getHomeMetaTitle,
  getHomePreviewPageLimit,
  getHomePreviewSectionChildrenLimit,
  getHomeTitle,
  getShowPageLoadingModal,
} from '../../shared/config/settings'

export function HomePage() {
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const articleImagesApi = useMemo(() => createPublicArticleImagesApi(), [])
  const [previewItems, setPreviewItems] = useState<HomePreviewItem[] | null>(null)
  const [contentItems, setContentItems] = useState<HomePreviewItem[] | null>(null)
  const [previewImages, setPreviewImages] = useState<Record<string, string>>({})

  useEffect(() => {
    const previousTitle = document.title
    document.title = getHomeMetaTitle() || getHomeTitle()
    setMetaDescription(getHomeMetaDescription())

    return () => {
      document.title = previousTitle
      setMetaDescription('')
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    articlesApi
      .getPublishedArticles()
      .then(async (articles) => {
        if (cancelled) {
          return
        }

        const items = buildHomePreviewItems(
          articles,
          getHomePreviewPageLimit(),
          getHomePreviewSectionChildrenLimit(),
        )
        setPreviewItems(items)

        const contentList = buildHomeContentItems(
          articles,
          getHomePreviewPageLimit(),
          getHomePreviewSectionChildrenLimit(),
        )
        setContentItems(contentList)

        const idsNeedingImage = new Set<string>()
        for (const item of [...items, ...contentList]) {
          if (item.kind === 'page') {
            idsNeedingImage.add(resolveArticleId(item.article))
          } else {
            for (const child of item.children) {
              idsNeedingImage.add(resolveArticleId(child))
            }
          }
        }

        const entries = await Promise.all(
          [...idsNeedingImage].map(async (id) => {
            const images = await articleImagesApi.getArticleImages(id)
            return [id, pickPreviewImagePath(images)] as const
          }),
        )

        if (!cancelled) {
          setPreviewImages(
            Object.fromEntries(
              entries.filter((entry): entry is [string, string] => Boolean(entry[1])),
            ),
          )
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewItems([])
          setContentItems([])
        }
      })

    return () => {
      cancelled = true
    }
  }, [articleImagesApi, articlesApi])

  return (
    <>
      <Breadcrumbs items={[]} />

      {previewItems === null ? (
        <LoadingModal open={getShowPageLoadingModal()} />
      ) : (
        <div className="d-grid gap-4">
          {previewItems.map((item) =>
            item.kind === 'page' ? (
              <StandardPreviewCard
                key={resolveArticleId(item.article)}
                article={item.article}
                imagePath={previewImages[resolveArticleId(item.article)]}
              />
            ) : (
              <section key={resolveArticleId(item.article)}>
                <PreviewLink article={item.article} className="h4 d-block mb-3 text-decoration-none">
                  {item.article.title}
                </PreviewLink>

                {item.article.preview ? (
                  <div
                    className="public-preview__text mb-3"
                    dangerouslySetInnerHTML={{ __html: item.article.preview }}
                  />
                ) : null}

                {item.children.length > 0 ? (
                  <div className="row g-3 mt-1">
                    {item.children.map((child) => (
                      <div className="col-12 col-md-4" key={resolveArticleId(child)}>
                        <StandardPreviewCard
                          article={child}
                          imagePath={previewImages[resolveArticleId(child)]}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            ),
          )}
        </div>
      )}

      <h1 className="mb-0">{getHomeTitle()}</h1>

      {contentItems === null ? null : (
        <div className="d-grid gap-4">
          {contentItems.map((item) =>
            item.kind === 'page' ? (
              <StandardPreviewCard
                key={resolveArticleId(item.article)}
                article={item.article}
                imagePath={previewImages[resolveArticleId(item.article)]}
                text={item.article.content}
              />
            ) : (
              <section key={resolveArticleId(item.article)}>
                <PreviewLink article={item.article} className="h4 d-block mb-3 text-decoration-none">
                  {item.article.title}
                </PreviewLink>

                {item.children.length > 0 ? (
                  <div className="row g-3 mt-1">
                    {item.children.map((child) => (
                      <div className="col-12 col-md-4" key={resolveArticleId(child)}>
                        <StandardPreviewCard
                          article={child}
                          imagePath={previewImages[resolveArticleId(child)]}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}

                {item.article.content ? (
                  <div
                    className="public-card p-4 p-lg-5 mt-3"
                    dangerouslySetInnerHTML={{ __html: item.article.content }}
                  />
                ) : null}
              </section>
            ),
          )}
        </div>
      )}
    </>
  )
}
