import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import {
  createArticlesApi,
  type ArticleRecord,
} from '../features/articles/articlesApi'
import {
  sanitizeArticleCursorPath,
  type ArticleListingMode,
} from '../features/articles/articlesApiHelpers'
import { getArticlesItemsPerPage } from '../../shared/config/siteSettings'
import {
  readStoredArticlesGridContext,
  writeStoredArticlesGridContext,
  type ArticleGridFilters,
} from '../features/articles/articlesGridStorage'
import type { ArticlesGridNavigationState } from '../features/articles/articlesGridRoute'
import { useAdminAuth } from '../auth/useAdminAuth'
import { useAdminApiErrorHandler } from '../auth/useAdminApiErrorHandler'
import { Feedback } from '../components/Feedback'
import { ConfirmModal } from '../components/ConfirmModal'
import { ArticlesBulkActionsModal } from '../components/ArticlesBulkActionsModal'

type BreadcrumbItem = {
  id: string
  title: string
}

type ChildMenuState = {
  articleId: string
  top: number
  left: number
}

const initialFilters: ArticleGridFilters = {
  title: '',
  type: '',
  status: '',
  publishedAfter: '',
  publishedBefore: '',
}

const listingModeOptions: Array<{ value: ArticleListingMode; label: string }> = [
  { value: 'cursor', label: 'Cursor listing' },
  { value: 'position', label: 'Position order' },
]

const articleTypeOptions = [
  { value: '', label: 'All types' },
  { value: 'page', label: 'Page' },
  { value: 'section', label: 'Section' },
  { value: 'external_url', label: 'External URL' },
]

const statusOptions = [
  { value: '', label: 'Any status' },
  { value: '1', label: 'New' },
  { value: '2', label: 'Active' },
  { value: '3', label: 'In review' },
  { value: '4', label: 'Deleted' },
]

const statusLabels: Record<number, string> = {
  1: 'New',
  2: 'Active',
  3: 'In review',
  4: 'Deleted',
}

const childTypeOptions = [
  { value: 'section', label: 'Section' },
  { value: 'page', label: 'Page' },
  { value: 'external_url', label: 'External URL' },
] as const

function formatDate(value?: string | null): string {
  if (!value) {
    return 'Not set'
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleString()
}

function formatParent(value?: ArticleRecord['parent']): string {
  if (!value) {
    return 'Root'
  }

  if (typeof value === 'string') {
    return value
  }

  if (typeof value.title === 'string' && value.title.trim()) {
    return value.title
  }

  if (typeof value['@id'] === 'string' && value['@id']) {
    return value['@id']
  }

  return 'Root'
}

function buildDeleteConfirmMessage(selectedCount: number, includesSection: boolean): string {
  if (includesSection) {
    return `Delete ${selectedCount} selected items? selected sections will remove all descendants`
  }

  return `Delete ${selectedCount} selected items?`
}

export function ArticlesPage() {
  const { token } = useAdminAuth()
  const handleApiError = useAdminApiErrorHandler()
  const articlesApi = useMemo(() => createArticlesApi(), [])
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const currentParentId = searchParams.get('parentId') ?? ''
  const navigationState = location.state as ArticlesGridNavigationState | null
  const restoredGridContext =
    navigationState?.restoreGridContext ? readStoredArticlesGridContext() : null
  const shouldUseRestoredGridContext =
    restoredGridContext?.pathname === location.pathname &&
    restoredGridContext.search === location.search
  const [listingMode, setListingMode] = useState<ArticleListingMode>(
    shouldUseRestoredGridContext ? restoredGridContext.listingMode : 'cursor',
  )
  const [filters, setFilters] = useState<ArticleGridFilters>(
    shouldUseRestoredGridContext ? restoredGridContext.filters : initialFilters,
  )
  const [articles, setArticles] = useState<ArticleRecord[]>([])
  const [breadcrumbs, setBreadcrumbs] = useState<BreadcrumbItem[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [movingArticleIri, setMovingArticleIri] = useState<string>()
  const [deleting, setDeleting] = useState(false)
  const [bulkStatus, setBulkStatus] = useState('2')
  const [changingStatus, setChangingStatus] = useState(false)
  const [actionsModalOpen, setActionsModalOpen] = useState(false)
  const [pendingDeleteTargets, setPendingDeleteTargets] = useState<ArticleRecord[] | null>(null)
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [nextPagePath, setNextPagePath] = useState<string>()
  const [reloadNonce, setReloadNonce] = useState(0)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [childMenu, setChildMenu] = useState<ChildMenuState | null>(null)
  const childMenuRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const locationNotice = location.state?.notice

    if (typeof locationNotice !== 'string' || !locationNotice.trim()) {
      return
    }

    setNotice(locationNotice)
    navigate(location.pathname + location.search, { replace: true, state: null })
  }, [location.pathname, location.search, location.state, navigate])

  useEffect(() => {
    writeStoredArticlesGridContext({
      pathname: location.pathname,
      search: location.search,
      listingMode,
      filters,
    })
  }, [filters, listingMode, location.pathname, location.search])

  useEffect(() => {
    if (!token) {
      setArticles([])
      setTotalItems(0)
      setNextPagePath(undefined)
      setError('Admin session is missing a bearer token.')
      return
    }

    let cancelled = false
    setLoading(true)
    setError(undefined)

    const loadArticles = async () => {
      const hasActiveFilter = Boolean(
        filters.title.trim() ||
          filters.type ||
          filters.status ||
          filters.publishedAfter ||
          filters.publishedBefore,
      )

      const collection = await articlesApi.getCollection(
        token,
        {
          isRoot: hasActiveFilter ? undefined : !currentParentId,
          title: filters.title,
          type: filters.type,
          parentId: currentParentId || undefined,
          status: filters.status,
          publishedAfter: filters.publishedAfter,
          publishedBefore: filters.publishedBefore,
        },
        undefined,
        listingMode,
      )

      let nextBreadcrumbs: BreadcrumbItem[] = []

      if (currentParentId) {
        try {
          const currentArticle = await articlesApi.getOne(token, currentParentId)
          const currentArticleId =
            currentArticle.id ?? currentArticle['@id'].split('/').pop() ?? ''
          const chain = Array.isArray(currentArticle.parentChain)
            ? currentArticle.parentChain.filter(
                (item): item is BreadcrumbItem =>
                  Boolean(
                    item &&
                      typeof item.id === 'string' &&
                      item.id.trim() &&
                      typeof item.title === 'string' &&
                      item.title.trim(),
                  ),
              )
            : []

          nextBreadcrumbs =
            currentArticleId && !chain.some((item) => item.id === currentArticleId)
              ? [
                  ...chain,
                  {
                    id: currentArticleId,
                    title: currentArticle.title,
                  },
                ]
              : chain
        } catch {
          nextBreadcrumbs = []
        }
      }

      if (cancelled) {
        return
      }

      setArticles(collection.member)
      setTotalItems(collection.totalItems)
      setNextPagePath(
        listingMode === 'cursor' && collection.member.length >= getArticlesItemsPerPage()
          ? sanitizeArticleCursorPath(collection.view?.next)
          : undefined,
      )
      setBreadcrumbs(nextBreadcrumbs)
      setSelectedIds([])
    }

    void loadArticles()
      .catch((loadError: unknown) => {
        if (cancelled) {
          return
        }

        setArticles([])
        setTotalItems(0)
        setNextPagePath(undefined)
        setBreadcrumbs([])
        setSelectedIds([])
        const message = handleApiError(loadError, 'Failed to load articles.')
        if (message) {
          setError(message)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [articlesApi, currentParentId, filters, handleApiError, listingMode, reloadNonce, token])

  useEffect(() => {
    if (!childMenu) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      const target = event.target
      if (!(target instanceof Node)) {
        return
      }

      if (childMenuRef.current?.contains(target)) {
        return
      }

      setChildMenu(null)
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setChildMenu(null)
      }
    }

    function handleViewportChange() {
      setChildMenu(null)
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('scroll', handleViewportChange, true)
    window.addEventListener('resize', handleViewportChange)
    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('resize', handleViewportChange)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [childMenu])

  const visibleIds = articles.map((article) => article['@id'])
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))

  async function handleLoadMore() {
    if (!token || listingMode !== 'cursor' || !nextPagePath || loading || loadingMore) {
      return
    }

    setLoadingMore(true)
    setError(undefined)

    try {
      const response = await articlesApi.getCollection(token, undefined, nextPagePath)
      setArticles((current) => [...current, ...response.member])
      setTotalItems(response.totalItems)
      setNextPagePath(
        response.member.length >= getArticlesItemsPerPage()
          ? sanitizeArticleCursorPath(response.view?.next)
          : undefined,
      )
    } catch (loadError) {
      const message = handleApiError(loadError, 'Failed to load articles.')
      if (message) {
        setError(message)
      }
    } finally {
      setLoadingMore(false)
    }
  }

  async function handleMove(articleIri: string, direction: 'up' | 'down') {
    if (!token || listingMode !== 'position' || loading || movingArticleIri || deleting) {
      return
    }

    setMovingArticleIri(articleIri)
    setError(undefined)

    try {
      await articlesApi.move(token, articleIri, direction)
      setNextPagePath(undefined)
      setReloadNonce((current) => current + 1)
    } catch (moveError) {
      const message = handleApiError(moveError, 'Failed to move article.')
      if (message) {
        setError(message)
      }
    } finally {
      setMovingArticleIri(undefined)
    }
  }

  async function softDeleteArticleTree(article: ArticleRecord): Promise<void> {
    if (!token) {
      return
    }

    if (article.type === 'section' && article.id) {
      let nextPath: string | undefined

      do {
        const response = await articlesApi.getCollection(
          token,
          nextPath
            ? undefined
            : {
                isRoot: false,
                parentId: article.id,
                status: '2',
              },
          nextPath,
        )

        for (const child of response.member) {
          await softDeleteArticleTree(child)
        }

        nextPath = response.view?.next
      } while (nextPath)
    }

    await articlesApi.patch(token, article['@id'], {
      status: 4,
      deletedAt: new Date().toISOString(),
    })
  }

  function requestDelete(targetArticles: ArticleRecord[]) {
    if (targetArticles.length === 0) {
      return
    }

    setPendingDeleteTargets(targetArticles)
  }

  async function deleteArticles(targetArticles: ArticleRecord[]) {
    if (!token || targetArticles.length === 0 || deleting) {
      return
    }

    setDeleting(true)
    setError(undefined)

    try {
      for (const article of targetArticles) {
        await softDeleteArticleTree(article)
      }

      setSelectedIds([])
      setReloadNonce((current) => current + 1)
    } catch (deleteError) {
      const message = handleApiError(deleteError, 'Failed to delete selected articles.')
      if (message) {
        setError(message)
      }
    } finally {
      setDeleting(false)
    }
  }

  async function handleConfirmDelete() {
    const targets = pendingDeleteTargets
    setPendingDeleteTargets(null)

    if (targets) {
      await deleteArticles(targets)
    }
  }

  async function applyBulkStatus(targetArticles: ArticleRecord[], nextStatus: string) {
    if (!token || targetArticles.length === 0 || changingStatus) {
      return
    }

    setChangingStatus(true)
    setError(undefined)

    try {
      for (const article of targetArticles) {
        await articlesApi.patch(token, article['@id'], { status: Number(nextStatus) })
      }

      setSelectedIds([])
      setActionsModalOpen(false)
      setNotice(`Updated status for ${targetArticles.length} article${targetArticles.length === 1 ? '' : 's'}`)
      setReloadNonce((current) => current + 1)
    } catch (statusError) {
      const message = handleApiError(statusError, 'Failed to update status for selected articles.')
      if (message) {
        setError(message)
      }
    } finally {
      setChangingStatus(false)
    }
  }

  function handleToggleChildMenu(
    event: React.MouseEvent<HTMLButtonElement>,
    articleId: string,
  ) {
    const rect = event.currentTarget.getBoundingClientRect()

    setChildMenu((current) =>
      current?.articleId === articleId
        ? null
        : {
            articleId,
            top: rect.bottom + 6,
            left: rect.right,
          },
    )
  }

  return (
    <>
      <div className="admin-articles-page d-grid gap-4">
      <section className="admin-panel p-4 p-lg-5">
        <div className="d-flex flex-column flex-xl-row gap-3 justify-content-between align-items-xl-end">
          <div>
            <p className="text-uppercase small text-secondary mb-2">Articles</p>
            <h2 className="h3 mb-2">Reference CRUD resource</h2>
            <p className="text-secondary mb-0">
              The first admin resource is now wired to the protected article
              collection. Editor flows live on dedicated routes.
            </p>
          </div>

          <div className="d-flex gap-2 align-items-start">
            <Link className="btn btn-dark" to="/articles/new?type=section">
              New section
            </Link>
          </div>
        </div>
      </section>

      <section className="admin-panel p-4 pb-4">
        <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
          {breadcrumbs.length > 0 ? (
            <Link className="fw-semibold text-decoration-none" to="/articles">
              Root
            </Link>
          ) : (
            <span className="fw-semibold">Root</span>
          )}
          {breadcrumbs.map((breadcrumb, index) => (
            <div className="d-flex gap-2 align-items-center" key={breadcrumb.id}>
              <span className="text-secondary">{'>'}</span>
              {index === breadcrumbs.length - 1 ? (
                <span className="fw-semibold">{breadcrumb.title}</span>
              ) : (
                <Link
                  className="text-decoration-none"
                  to={`/articles?parentId=${breadcrumb.id}`}
                >
                  {breadcrumb.title}
                </Link>
              )}
            </div>
          ))}
        </div>

        <Feedback
          message={notice ? { type: 'success', text: notice } : null}
          onClose={() => setNotice(undefined)}
        />

        <div className="row g-3">
          <div className="col-12 col-md-6 col-xl-2">
            <label className="form-label" htmlFor="article-listing-mode">
              Listing mode
            </label>
            <select
              id="article-listing-mode"
              className="form-select"
              value={listingMode}
              onChange={(event) => {
                setListingMode(event.target.value as ArticleListingMode)
                setNextPagePath(undefined)
              }}
            >
              {listingModeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-xl-4">
            <label className="form-label" htmlFor="article-title">
              Title
            </label>
            <input
              id="article-title"
              className="form-control"
              value={filters.title}
              onChange={(event) =>
                setFilters((current) => ({ ...current, title: event.target.value }))
              }
              placeholder="Search by title"
              type="text"
            />
          </div>

          <div className="col-12 col-md-6 col-xl-2">
            <label className="form-label" htmlFor="article-type">
              Type
            </label>
            <select
              id="article-type"
              className="form-select"
              value={filters.type}
              onChange={(event) =>
                setFilters((current) => ({ ...current, type: event.target.value }))
              }
            >
              {articleTypeOptions.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <label className="form-label" htmlFor="article-status">
              Status
            </label>
            <select
              id="article-status"
              className="form-select"
              value={filters.status}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  status: event.target.value,
                }))
              }
            >
              {statusOptions.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6 col-xl-2">
            <label className="form-label" htmlFor="article-published-after">
              Published from
            </label>
            <input
              id="article-published-after"
              className="form-control"
              type="date"
              value={filters.publishedAfter}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  publishedAfter: event.target.value,
                }))
              }
            />
          </div>

          <div className="col-12 col-md-6 col-xl-2">
            <label className="form-label" htmlFor="article-published-before">
              Published to
            </label>
            <input
              id="article-published-before"
              className="form-control"
              type="date"
              value={filters.publishedBefore}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  publishedBefore: event.target.value,
                }))
              }
            />
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center mt-3">
          <button
            className="btn btn-outline-secondary"
            type="button"
            onClick={() => {
              setListingMode('cursor')
              setFilters(initialFilters)
              setNextPagePath(undefined)
              setSearchParams(currentParentId ? { parentId: currentParentId } : {})
            }}
          >
            Reset filters
          </button>
          <span className="small text-secondary">
            Results: {loading ? 'Loading...' : totalItems}
          </span>
          <span className="small text-secondary">
            Mode:{' '}
            {listingMode === 'cursor'
              ? 'cursor pagination via Hydra `view.next`'
              : 'business order by `position asc`'}
          </span>
          <span className="small text-secondary">
            Scope: {currentParentId ? 'children of current section' : 'root sections'}
          </span>
        </div>
      </section>

      <section className="admin-panel admin-articles-grid">
        {error ? (
          <div className="p-4">
            <Feedback
              message={{ type: 'error', text: error }}
              onClose={() => setError(undefined)}
            />
          </div>
        ) : null}

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th className="ps-4">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={(event) =>
                      setSelectedIds(
                        event.target.checked ? visibleIds : [],
                      )
                    }
                  />
                </th>
                <th>Title</th>
                <th>Type</th>
                <th>Parent</th>
                <th>Status</th>
                <th>Published</th>
                <th className="pe-4 text-end">
                  <button
                    className="btn btn-sm btn-outline-secondary me-2"
                    type="button"
                    disabled={loading || loadingMore || deleting || !!movingArticleIri}
                    onClick={() => {
                      setNextPagePath(undefined)
                      setReloadNonce((current) => current + 1)
                    }}
                  >
                    Refresh
                  </button>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    type="button"
                    disabled={selectedIds.length === 0 || changingStatus || deleting || loading}
                    onClick={() => setActionsModalOpen(true)}
                  >
                    Actions{selectedIds.length > 0 ? ` (${selectedIds.length})` : ''}
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {articles.length === 0 && !loading ? (
                <tr>
                  <td className="px-4 py-4 text-secondary" colSpan={7}>
                    {currentParentId
                      ? 'No child articles matched the current filters.'
                      : 'No root sections matched the current filters.'}
                  </td>
                </tr>
              ) : null}

              {articles.map((article) => {
                const articleId = article.id ?? article['@id'].split('/').pop()
                const isSection = article.type === 'section'

                return (
                  <tr key={article['@id']}>
                    <td className="ps-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(article['@id'])}
                        onChange={(event) =>
                          setSelectedIds((current) =>
                            event.target.checked
                              ? [...current, article['@id']]
                              : current.filter((id) => id !== article['@id']),
                          )
                        }
                      />
                    </td>
                    <td>
                      {isSection && articleId ? (
                        <Link
                          className="text-decoration-none fw-semibold"
                          to={`/articles?parentId=${articleId}`}
                        >
                          {article.title}
                        </Link>
                      ) : articleId ? (
                        <Link
                          className="text-decoration-none fw-semibold"
                          to={`/articles/${articleId}`}
                        >
                          {article.title}
                        </Link>
                      ) : (
                        <span className="fw-semibold">{article.title}</span>
                      )}
                      <div className="small text-secondary">
                        {article.slug || 'Slug will be generated by backend'}
                      </div>
                    </td>
                    <td>{article.type || 'Unknown'}</td>
                    <td className="small text-secondary">
                      {formatParent(article.parent)}
                    </td>
                    <td>{statusLabels[article.status ?? 0] ?? 'Not set'}</td>
                    <td className="small text-secondary">
                      {formatDate(article.publishedAt)}
                    </td>
                    <td className="pe-4">
                      <div className="d-flex justify-content-end flex-wrap gap-2">
                        {articleId ? (
                          <Link
                            className="btn btn-sm btn-outline-secondary"
                            to={`/articles/${articleId}`}
                          >
                            Edit
                          </Link>
                        ) : null}

                        <button
                          className="btn btn-sm btn-outline-danger"
                          type="button"
                          disabled={deleting || loading}
                          onClick={() => requestDelete([article])}
                        >
                          Delete
                        </button>

                        {isSection && articleId ? (
                          <button
                            className="btn btn-sm btn-dark"
                            type="button"
                            onClick={(event) => handleToggleChildMenu(event, articleId)}
                          >
                            Add child
                          </button>
                        ) : null}

                        {listingMode === 'position' ? (
                          <>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              type="button"
                              disabled={loading || movingArticleIri === article['@id']}
                              onClick={() => handleMove(article['@id'], 'up')}
                            >
                              Up
                            </button>
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              type="button"
                              disabled={loading || movingArticleIri === article['@id']}
                              onClick={() => handleMove(article['@id'], 'down')}
                            >
                              Down
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                )
              })}

              {loading ? (
                <tr>
                  <td className="px-4 py-4 text-secondary" colSpan={7}>
                    Loading articles...
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 p-4 border-top">
          <div className="small text-secondary">
            {articles.length > 0
              ? `Loaded ${articles.length} of ${totalItems} articles`
              : 'No loaded articles yet'}
          </div>

          {listingMode === 'cursor' && nextPagePath ? (
            <button
              className="btn btn-dark"
              type="button"
              onClick={handleLoadMore}
              disabled={loading || loadingMore}
            >
              {loadingMore ? 'Loading more...' : 'Load next slice'}
            </button>
          ) : listingMode !== 'cursor' ? (
            <button className="btn btn-dark" type="button" disabled>
              Cursor navigation disabled
            </button>
          ) : null}
        </div>
      </section>
      </div>

      <ArticlesBulkActionsModal
        open={actionsModalOpen}
        selectedCount={selectedIds.length}
        bulkStatus={bulkStatus}
        onBulkStatusChange={setBulkStatus}
        changingStatus={changingStatus}
        onApplyStatus={() =>
          applyBulkStatus(
            articles.filter((article) => selectedIds.includes(article['@id'])),
            bulkStatus,
          )
        }
        onRequestDelete={() => {
          setActionsModalOpen(false)
          requestDelete(articles.filter((article) => selectedIds.includes(article['@id'])))
        }}
        onClose={() => setActionsModalOpen(false)}
      />

      <ConfirmModal
        open={pendingDeleteTargets !== null}
        title="Delete articles"
        message={
          pendingDeleteTargets
            ? buildDeleteConfirmMessage(
                pendingDeleteTargets.length,
                pendingDeleteTargets.some((article) => article.type === 'section'),
              )
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteTargets(null)}
      />

      {childMenu
        ? createPortal(
            <div
              ref={childMenuRef}
              className="admin-actions-menu__panel is-floating"
              style={{
                top: `${childMenu.top}px`,
                left: `${childMenu.left}px`,
              }}
            >
              {childTypeOptions.map((option) => (
                <Link
                  className="admin-actions-menu__link"
                  key={option.value}
                  to={`/articles/new?type=${option.value}&parentId=${encodeURIComponent(childMenu.articleId)}`}
                  onClick={() => setChildMenu(null)}
                >
                  {option.label}
                </Link>
              ))}
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
