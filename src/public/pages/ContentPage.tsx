import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'
import {
  createPublicArticlesApi,
  type PublicArticleRecord,
} from '../features/articles/publicArticlesApi'
import {
  buildGallerySlides,
  createPublicArticleImagesApi,
  pickMainImagePath,
  pickPreviewImagePath,
  type PublicArticleImageRecord,
} from '../features/articles/publicArticleImagesApi'
import {
  buildBreadcrumbTailItems,
  extractSlugFromPath,
  resolveArticleId,
} from '../features/articles/publicMenuHelpers'
import { ChevronDown } from 'react-bootstrap-icons'
import { LoadingModal } from '../components/LoadingModal'
import { IconButton } from '../components/IconButton'
import { resolveArticleSkinType, resolveCardView, resolveDetailView } from '../skins/registry'
import type { PublicLayoutOutletContext } from '../components/PublicLayout'
import { setMetaDescription } from '../utils/pageMeta'
import { getShowPageLoadingModal, getShowPagePreview } from '../../shared/config/siteSettings'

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
  const { setBreadcrumbTail, setPageTitle } = useOutletContext<PublicLayoutOutletContext>()
  const slug = extractSlugFromPath(location.pathname)
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const articleImagesApi = useMemo(() => createPublicArticleImagesApi(), [])
  const [state, setState] = useState<ContentState>({ status: 'loading' })
  const [sectionChildren, setSectionChildren] = useState<SectionChildrenState | null>(null)
  const [galleryOpen, setGalleryOpen] = useState(false)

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

  useEffect(() => {
    setBreadcrumbTail(state.status === 'ready' ? buildBreadcrumbTailItems(state.article) : [])
    setPageTitle(state.status === 'ready' ? state.article.title : '')

    return () => {
      setBreadcrumbTail([])
      setPageTitle('')
    }
  }, [state, setBreadcrumbTail, setPageTitle])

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

  const images = useMemo(() => (state.status === 'ready' ? state.images : []), [state])
  const gallerySlides = useMemo(() => buildGallerySlides(images), [images])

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

  const { article } = state
  const isSection = article.type === 'section'
  const showPreview = isSection
    ? Boolean(article.preview)
    : getShowPagePreview() && Boolean(article.preview)
  const DetailView = resolveDetailView(resolveArticleSkinType(article.type), article.skin?.name)

  const mainImagePath = pickMainImagePath(images)
  const galleryIndex = mainImagePath
    ? Math.max(gallerySlides.findIndex((slide) => slide.src === mainImagePath), 0)
    : 0

  return (
    <>
      {DetailView ? (
        <DetailView
          article={article}
          mainImagePath={mainImagePath}
          onImageClick={mainImagePath ? () => setGalleryOpen(true) : undefined}
          showPreview={showPreview}
        />
      ) : null}

      {isSection ? (
        <>
          {sectionChildren && sectionChildren.children.length > 0 ? (
            <div className="d-grid gap-3">
              {sectionChildren.children.map((child) => {
                const ChildCardView = resolveCardView(
                  resolveArticleSkinType(child.type),
                  child.skin?.name,
                )

                return (
                  <ChildCardView
                    key={resolveArticleId(child)}
                    article={child}
                    imagePath={sectionChildren.childImages[resolveArticleId(child)]}
                  />
                )
              })}
            </div>
          ) : null}

          {sectionChildren?.nextPath ? (
            <div className="text-center">
              <IconButton
                icon={ChevronDown}
                label={sectionChildren.loadingMore ? 'Loading…' : 'Load more'}
                className="btn btn-outline-primary"
                onClick={() => void handleLoadMoreChildren()}
                disabled={sectionChildren.loadingMore}
                loading={sectionChildren.loadingMore}
              />
            </div>
          ) : null}
        </>
      ) : null}

      <Lightbox
        open={galleryOpen}
        close={() => setGalleryOpen(false)}
        index={galleryIndex}
        slides={gallerySlides}
      />
    </>
  )
}
