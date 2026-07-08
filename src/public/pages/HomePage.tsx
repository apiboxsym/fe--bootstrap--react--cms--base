import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { LoadingModal } from '../components/LoadingModal'
import { PreviewLink, StandardPreviewCard } from '../components/StandardPreviewCard'
import type { PublicLayoutOutletContext } from '../components/PublicLayout'
import { setMetaDescription } from '../utils/pageMeta'
import {
  createPublicArticlesApi,
} from '../features/articles/publicArticlesApi'
import {
  createPublicArticleImagesApi,
  pickMainImagePath,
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
} from '../../shared/config/siteSettings'

export function HomePage() {
  const { setBreadcrumbTail, setPageTitle } = useOutletContext<PublicLayoutOutletContext>()
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const articleImagesApi = useMemo(() => createPublicArticleImagesApi(), [])
  const [previewItems, setPreviewItems] = useState<HomePreviewItem[] | null>(null)
  const [contentItems, setContentItems] = useState<HomePreviewItem[] | null>(null)
  const [previewImages, setPreviewImages] = useState<Record<string, string>>({})
  const [heroImages, setHeroImages] = useState<Record<string, string>>({})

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
    setBreadcrumbTail([])
    setPageTitle(getHomeTitle())

    return () => {
      setPageTitle('')
    }
  }, [setBreadcrumbTail, setPageTitle])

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
          idsNeedingImage.add(resolveArticleId(item.article))
          if (item.kind === 'section') {
            for (const child of item.children) {
              idsNeedingImage.add(resolveArticleId(child))
            }
          }
        }

        const entries = await Promise.all(
          [...idsNeedingImage].map(async (id) => {
            const images = await articleImagesApi.getArticleImages(id)
            return { id, previewPath: pickPreviewImagePath(images), heroPath: pickMainImagePath(images) }
          }),
        )

        if (!cancelled) {
          setPreviewImages(
            Object.fromEntries(
              entries
                .filter((entry): entry is typeof entry & { previewPath: string } =>
                  Boolean(entry.previewPath),
                )
                .map((entry) => [entry.id, entry.previewPath]),
            ),
          )
          setHeroImages(
            Object.fromEntries(
              entries
                .filter((entry): entry is typeof entry & { heroPath: string } => Boolean(entry.heroPath))
                .map((entry) => [entry.id, entry.heroPath]),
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
      {previewItems === null ? (
        <LoadingModal open={getShowPageLoadingModal()} />
      ) : previewItems.length > 0 ? (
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
                <div className="d-flex flex-column flex-sm-row gap-3 mb-3">
                  {previewImages[resolveArticleId(item.article)] ? (
                    <PreviewLink article={item.article} className="public-preview__image-link flex-shrink-0">
                      <img
                        src={previewImages[resolveArticleId(item.article)]}
                        alt={item.article.title}
                        className="public-preview__image rounded"
                      />
                    </PreviewLink>
                  ) : null}

                  <div className="flex-grow-1 min-w-0">
                    <PreviewLink article={item.article} className="h4 d-block mb-3 text-decoration-none">
                      {item.article.title}
                    </PreviewLink>

                    {item.article.preview ? (
                      <div
                        className="public-preview__text"
                        dangerouslySetInnerHTML={{ __html: item.article.preview }}
                      />
                    ) : null}
                  </div>
                </div>

                {item.children.length > 0 ? (
                  <div className="row g-3 mt-1">
                    {item.children.map((child) => (
                      <div className="col-12" key={resolveArticleId(child)}>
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
      ) : null}

      <hr className="my-0" />

      {contentItems && contentItems.length > 0 ? (
        <div className="d-grid gap-4">
          {contentItems.map((item) =>
            item.kind === 'page' ? (
              <div className="row g-4" key={resolveArticleId(item.article)}>
                {heroImages[resolveArticleId(item.article)] ? (
                  <div className="col-12 col-md-5 col-lg-4">
                    <PreviewLink article={item.article} className="public-content__image-trigger">
                      <img
                        src={heroImages[resolveArticleId(item.article)]}
                        alt={item.article.title}
                        className="public-content__image rounded"
                      />
                    </PreviewLink>
                  </div>
                ) : null}

                <div
                  className={
                    heroImages[resolveArticleId(item.article)] ? 'col-12 col-md-7 col-lg-8' : 'col-12'
                  }
                >
                  <div className="public-card p-4 p-lg-5">
                    <PreviewLink
                      article={item.article}
                      className="public-preview__title h5 d-block mb-3 text-decoration-none"
                    >
                      {item.article.title}
                    </PreviewLink>

                    {item.article.content ? (
                      <div dangerouslySetInnerHTML={{ __html: item.article.content }} />
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <section key={resolveArticleId(item.article)}>
                <div className="row g-4">
                  {heroImages[resolveArticleId(item.article)] ? (
                    <div className="col-12 col-md-5 col-lg-4">
                      <PreviewLink article={item.article} className="public-content__image-trigger">
                        <img
                          src={heroImages[resolveArticleId(item.article)]}
                          alt={item.article.title}
                          className="public-content__image rounded"
                        />
                      </PreviewLink>
                    </div>
                  ) : null}

                  <div
                    className={
                      heroImages[resolveArticleId(item.article)] ? 'col-12 col-md-7 col-lg-8' : 'col-12'
                    }
                  >
                    <div className="public-card p-4 p-lg-5">
                      <PreviewLink
                        article={item.article}
                        className="public-preview__title h5 d-block mb-3 text-decoration-none"
                      >
                        {item.article.title}
                      </PreviewLink>

                      {item.article.content ? (
                        <div dangerouslySetInnerHTML={{ __html: item.article.content }} />
                      ) : null}
                    </div>
                  </div>
                </div>

                {item.children.length > 0 ? (
                  <div className="row g-3 mt-4">
                    {item.children.map((child) => (
                      <div className="col-12" key={resolveArticleId(child)}>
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
      ) : null}
    </>
  )
}
