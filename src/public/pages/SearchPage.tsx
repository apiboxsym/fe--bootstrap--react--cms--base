import { useEffect, useMemo, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import {
  createPublicArticlesApi,
  type PublicArticleRecord,
} from '../features/articles/publicArticlesApi'
import {
  createPublicArticleImagesApi,
  pickPreviewImagePath,
} from '../features/articles/publicArticleImagesApi'
import {
  escapeHtml,
  findSearchMatchFields,
  highlightSearchMatch,
  resolveArticleId,
} from '../features/articles/publicMenuHelpers'
import { ChevronDown } from 'react-bootstrap-icons'
import { LoadingModal } from '../components/LoadingModal'
import { IconButton } from '../components/IconButton'
import { resolveArticleSkinType, resolveCardView } from '../skins/registry'
import type { PublicLayoutOutletContext } from '../components/PublicLayout'
import { getShowPageLoadingModal } from '../../shared/config/siteSettings'

type SearchState = {
  query: string
  results: PublicArticleRecord[]
  totalItems: number
  nextPath?: string
  loadingMore: boolean
}

/**
 * Picks which field's text the card should display (preferring `preview`,
 * the card's normal default) and highlights the match inline within it —
 * falling back to `content` when the match isn't in `preview` at all, so the
 * highlighted word is actually visible. Also highlights the title itself
 * when the match is there.
 */
function buildSearchHighlights(
  article: PublicArticleRecord,
  query: string,
): { text?: string; titleHtml?: string } {
  const matchFields = findSearchMatchFields(article, query)

  const titleHtml = matchFields.includes('title')
    ? highlightSearchMatch(escapeHtml(article.title), query)
    : undefined

  const textField = matchFields.includes('preview')
    ? 'preview'
    : matchFields.includes('content')
      ? 'content'
      : null

  const text = textField ? highlightSearchMatch(article[textField] as string, query) : undefined

  return { text, titleHtml }
}

async function loadPreviewImages(
  articles: PublicArticleRecord[],
  articleImagesApi: ReturnType<typeof createPublicArticleImagesApi>,
): Promise<Record<string, string>> {
  const entries = await Promise.all(
    articles.map(async (article) => {
      const images = await articleImagesApi.getArticleImages(resolveArticleId(article))
      const path = pickPreviewImagePath(images)
      return path ? ([resolveArticleId(article), path] as const) : null
    }),
  )

  return Object.fromEntries(entries.filter((entry): entry is [string, string] => Boolean(entry)))
}

export function SearchPage() {
  const [searchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()
  const { setBreadcrumbTail, setPageTitle } = useOutletContext<PublicLayoutOutletContext>()
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const articleImagesApi = useMemo(() => createPublicArticleImagesApi(), [])
  const [state, setState] = useState<SearchState | null>(null)
  const [previewImages, setPreviewImages] = useState<Record<string, string>>({})

  useEffect(() => {
    setPageTitle(query ? `Search: "${query}"` : 'Search')
    setBreadcrumbTail([
      {
        id: 'search',
        title: 'Search',
        href: `/search?q=${encodeURIComponent(query)}`,
        isActive: true,
      },
    ])

    return () => {
      setBreadcrumbTail([])
      setPageTitle('')
    }
  }, [query, setBreadcrumbTail, setPageTitle])

  useEffect(() => {
    let cancelled = false
    setState(null)
    setPreviewImages({})

    if (!query) {
      setState({ query, results: [], totalItems: 0, loadingMore: false })
      return
    }

    articlesApi.searchArticles(query).then(async (page) => {
      if (cancelled) {
        return
      }

      setState({
        query,
        results: page.articles,
        totalItems: page.totalItems,
        nextPath: page.nextPath,
        loadingMore: false,
      })

      const images = await loadPreviewImages(page.articles, articleImagesApi)

      if (!cancelled) {
        setPreviewImages(images)
      }
    })

    return () => {
      cancelled = true
    }
  }, [articleImagesApi, articlesApi, query])

  async function handleLoadMore() {
    if (!state?.nextPath) {
      return
    }

    const cursorPath = state.nextPath
    setState((current) => (current ? { ...current, loadingMore: true } : current))

    const page = await articlesApi.searchArticles(query, cursorPath)
    const images = await loadPreviewImages(page.articles, articleImagesApi)

    setPreviewImages((current) => ({ ...current, ...images }))
    setState((current) =>
      current
        ? {
            ...current,
            results: [...current.results, ...page.articles],
            nextPath: page.nextPath,
            totalItems: page.totalItems,
            loadingMore: false,
          }
        : current,
    )
  }

  if (!query) {
    return (
      <div className="public-card p-4 p-lg-5">
        <p className="text-secondary mb-0">Enter a search term above.</p>
      </div>
    )
  }

  if (state === null) {
    return <LoadingModal open={getShowPageLoadingModal()} />
  }

  // The backend doesn't always include `totalItems` on anonymous responses
  // (a known quirk) — fall back to the number of results actually loaded so
  // far rather than reporting "No results" when there clearly are some.
  const displayCount = state.totalItems || state.results.length

  return (
    <>
      <p className="text-secondary">
        {state.results.length > 0
          ? `Found ${displayCount} result${displayCount === 1 ? '' : 's'} for "${state.query}"`
          : `No results for "${state.query}"`}
      </p>

      {state.results.length > 0 ? (
        <div className="d-grid gap-3">
          {state.results.map((article) => {
            const { text, titleHtml } = buildSearchHighlights(article, state.query)
            const CardView = resolveCardView(resolveArticleSkinType(article.type), article.skin?.name)

            return (
              <CardView
                key={resolveArticleId(article)}
                article={article}
                imagePath={previewImages[resolveArticleId(article)]}
                text={text}
                titleHtml={titleHtml}
              />
            )
          })}
        </div>
      ) : null}

      {state.nextPath ? (
        <div className="text-center">
          <IconButton
            icon={ChevronDown}
            label={state.loadingMore ? 'Loading…' : 'Load more'}
            className="btn btn-outline-primary"
            onClick={() => void handleLoadMore()}
            disabled={state.loadingMore}
            loading={state.loadingMore}
          />
        </div>
      ) : null}
    </>
  )
}
