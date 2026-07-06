import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  createPublicArticlesApi,
  type PublicArticleRecord,
} from '../features/articles/publicArticlesApi'
import {
  createPublicArticleImagesApi,
  pickPreviewImagePath,
  type PublicArticleImageRecord,
} from '../features/articles/publicArticleImagesApi'
import {
  buildBreadcrumbItems,
  extractSlugFromPath,
  resolveArticleId,
} from '../features/articles/publicMenuHelpers'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { LoadingModal } from '../components/LoadingModal'
import { StandardPreviewCard } from '../components/StandardPreviewCard'
import { setMetaDescription } from '../utils/pageMeta'
import { getShowPageLoadingModal } from '../../shared/config/settings'

type ContentState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'ready'; article: PublicArticleRecord; images: PublicArticleImageRecord[] }

type SectionChildrenState = {
  children: PublicArticleRecord[]
  childImages: Record<string, string>
  nextPath?: string
  loadingMore: boolean
}

export function ContentPage() {
  const location = useLocation()
  const slug = extractSlugFromPath(location.pathname)
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const articleImagesApi = useMemo(() => createPublicArticleImagesApi(), [])
  const [state, setState] = useState<ContentState>({ status: 'loading' })
  const [sectionChildren, setSectionChildren] = useState<SectionChildrenState | null>(null)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })

    articlesApi
      .getArticleBySlug(slug)
      .then(async (article) => {
        if (cancelled) {
          return
        }

        if (!article) {
          setState({ status: 'not-found' })
          return
        }

        const articleId = article.id
        const images = articleId ? await articleImagesApi.getArticleImages(articleId) : []

        if (cancelled) {
          return
        }

        setState({ status: 'ready', article, images })
      })
      .catch(() => {
        if (!cancelled) {
          setState({ status: 'not-found' })
        }
      })

    return () => {
      cancelled = true
    }
  }, [articleImagesApi, articlesApi, slug])

  const loadChildImages = useCallback(
    async (children: PublicArticleRecord[]): Promise<Record<string, string>> => {
      const entries = await Promise.all(
        children.map(async (child) => {
          const images = await articleImagesApi.getArticleImages(resolveArticleId(child))
          const path = pickPreviewImagePath(images)
          return path ? ([resolveArticleId(child), path] as const) : null
        }),
      )

      return Object.fromEntries(entries.filter((entry): entry is [string, string] => Boolean(entry)))
    },
    [articleImagesApi],
  )

  useEffect(() => {
    if (state.status !== 'ready' || state.article.type !== 'section') {
      setSectionChildren(null)
      return
    }

    const sectionId = resolveArticleId(state.article)
    let cancelled = false

    articlesApi.getArticleChildren(sectionId).then(async (page) => {
      if (cancelled) {
        return
      }

      const childImages = await loadChildImages(page.articles)

      if (!cancelled) {
        setSectionChildren({
          children: page.articles,
          childImages,
          nextPath: page.nextPath,
          loadingMore: false,
        })
      }
    })

    return () => {
      cancelled = true
    }
  }, [state, articlesApi, loadChildImages])

  useEffect(() => {
    if (state.status !== 'ready') {
      return
    }

    const previousTitle = document.title
    document.title = state.article.metaTitle || state.article.title
    setMetaDescription(state.article.metaDescription ?? '')

    return () => {
      document.title = previousTitle
      setMetaDescription('')
    }
  }, [state])

  async function handleLoadMoreChildren() {
    if (state.status !== 'ready' || !sectionChildren?.nextPath) {
      return
    }

    const sectionId = resolveArticleId(state.article)
    const cursorPath = sectionChildren.nextPath

    setSectionChildren((current) => (current ? { ...current, loadingMore: true } : current))

    const page = await articlesApi.getArticleChildren(sectionId, cursorPath)
    const newChildImages = await loadChildImages(page.articles)

    setSectionChildren((current) =>
      current
        ? {
            children: [...current.children, ...page.articles],
            childImages: { ...current.childImages, ...newChildImages },
            nextPath: page.nextPath,
            loadingMore: false,
          }
        : current,
    )
  }

  if (state.status === 'loading') {
    return <LoadingModal open={getShowPageLoadingModal()} />
  }

  if (state.status === 'not-found') {
    return (
      <div className="public-card p-4 p-lg-5">
        <h1 className="h3 mb-3">Page not found</h1>
        <p className="text-secondary mb-0">No published content matches this address.</p>
      </div>
    )
  }

  const { article, images } = state
  const isSection = article.type === 'section'

  return (
    <>
      <Breadcrumbs items={buildBreadcrumbItems(article)} />
      <h1 className="mb-0">{article.title}</h1>

      {isSection ? (
        <>
          {article.preview ? (
            <div
              className="public-preview__text"
              dangerouslySetInnerHTML={{ __html: article.preview }}
            />
          ) : null}

          {sectionChildren && sectionChildren.children.length > 0 ? (
            <div className="d-grid gap-3">
              {sectionChildren.children.map((child) => (
                <StandardPreviewCard
                  key={resolveArticleId(child)}
                  article={child}
                  imagePath={sectionChildren.childImages[resolveArticleId(child)]}
                />
              ))}
            </div>
          ) : null}

          {sectionChildren?.nextPath ? (
            <div className="text-center">
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={() => void handleLoadMoreChildren()}
                disabled={sectionChildren.loadingMore}
              >
                {sectionChildren.loadingMore ? 'Loading…' : 'Load more'}
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {article.content ? (
        <div className="public-card p-4 p-lg-5" dangerouslySetInnerHTML={{ __html: article.content }} />
      ) : null}

      {images.length > 0 ? (
        <div className="row g-3">
          {images.map((image) => {
            const variant = Object.values(image.images ?? {})[0]
            if (!variant?.path) {
              return null
            }

            return (
              <div className="col-6 col-md-4 col-lg-3" key={image.id ?? image['@id']}>
                <img
                  src={variant.path}
                  alt={image.description ?? ''}
                  className="img-fluid rounded"
                />
              </div>
            )
          })}
        </div>
      ) : null}
    </>
  )
}
