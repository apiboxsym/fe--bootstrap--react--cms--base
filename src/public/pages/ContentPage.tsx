import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  createPublicArticlesApi,
  type PublicArticleRecord,
} from '../features/articles/publicArticlesApi'
import {
  createPublicArticleImagesApi,
  type PublicArticleImageRecord,
} from '../features/articles/publicArticleImagesApi'
import { buildBreadcrumbItems, extractSlugFromPath } from '../features/articles/publicMenuHelpers'
import { Breadcrumbs } from '../components/Breadcrumbs'

type ContentState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'ready'; article: PublicArticleRecord; images: PublicArticleImageRecord[] }

function setMetaDescription(content: string) {
  let tag = document.querySelector('meta[name="description"]')

  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute('name', 'description')
    document.head.appendChild(tag)
  }

  tag.setAttribute('content', content)
}

export function ContentPage() {
  const location = useLocation()
  const slug = extractSlugFromPath(location.pathname)
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const articleImagesApi = useMemo(() => createPublicArticleImagesApi(), [])
  const [state, setState] = useState<ContentState>({ status: 'loading' })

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

  if (state.status === 'loading') {
    return (
      <div className="public-card p-4 p-lg-5">
        <p className="text-secondary mb-0">Loading…</p>
      </div>
    )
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

  return (
    <>
      <Breadcrumbs items={buildBreadcrumbItems(article)} />
      <h1 className="mb-0">{article.title}</h1>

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
