import { useEffect, useMemo, useState } from 'react'
import { createArticlesApi, type ArticleRecord } from '../features/articles/articlesApi'
import { useAdminAuth } from '../auth/useAdminAuth'
import { HttpError } from '../../shared/types/http'

type ArticleFilterState = {
  title: string
  type: string
  parentId: string
  status: string
  publicationStatus: string
}

const initialFilters: ArticleFilterState = {
  title: '',
  type: '',
  parentId: '',
  status: '',
  publicationStatus: '',
}

const articleTypeOptions = [
  { value: '', label: 'All types' },
  { value: 'page', label: 'Page' },
  { value: 'section', label: 'Section' },
  { value: 'external_url', label: 'External URL' },
]

const articleStatusOptions = [
  { value: '', label: 'Any status' },
  { value: '1', label: 'New' },
  { value: '2', label: 'Active' },
  { value: '3', label: 'In review' },
  { value: '4', label: 'Deleted' },
]

const publicationStatusOptions = [
  { value: '', label: 'Any publication state' },
  { value: '1', label: 'Draft' },
  { value: '2', label: 'Published' },
  { value: '3', label: 'Archived' },
]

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

function formatParent(value?: string | null): string {
  if (!value) {
    return 'Root'
  }

  return value
}

function getErrorMessage(error: unknown): string {
  if (error instanceof HttpError && error.status === 401) {
    return 'Article collection requires a valid JWT. Log in again and retry.'
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Failed to load articles.'
}

export function ArticlesPage() {
  const { token } = useAdminAuth()
  const articlesApi = useMemo(() => createArticlesApi(), [])
  const [filters, setFilters] = useState<ArticleFilterState>(initialFilters)
  const [articles, setArticles] = useState<ArticleRecord[]>([])
  const [totalItems, setTotalItems] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string>()

  useEffect(() => {
    if (!token) {
      setArticles([])
      setTotalItems(0)
      setError('Admin session is missing a bearer token.')
      return
    }

    let cancelled = false
    setLoading(true)
    setError(undefined)

    void articlesApi
      .getCollection(token, {
        title: filters.title,
        type: filters.type,
        parentId: filters.parentId,
        status: filters.status,
        publicationStatus: filters.publicationStatus,
        page: 1,
      })
      .then((response) => {
        if (cancelled) {
          return
        }

        setArticles(response.member)
        setTotalItems(response.totalItems)
      })
      .catch((loadError: unknown) => {
        if (cancelled) {
          return
        }

        setArticles([])
        setTotalItems(0)
        setError(getErrorMessage(loadError))
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [articlesApi, filters, token])

  return (
    <div className="d-grid gap-4">
      <section className="admin-panel p-4 p-lg-5">
        <div className="d-flex flex-column flex-xl-row gap-3 justify-content-between align-items-xl-end">
          <div>
            <p className="text-uppercase small text-secondary mb-2">
              Articles
            </p>
            <h2 className="h3 mb-2">Reference CRUD resource</h2>
            <p className="text-secondary mb-0">
              The first admin resource is now wired to the protected article
              collection. It uses JWT, IRI-based relations, and server-driven
              ordering.
            </p>
          </div>

          <div className="admin-callout small">
            Query rules: `parent` in write payloads uses IRI, `parentId` in
            collection filters uses raw UUID.
          </div>
        </div>
      </section>

      <section className="admin-panel p-4">
        <div className="row g-3">
          <div className="col-12 col-xl-4">
            <label className="form-label" htmlFor="article-title">
              Title
            </label>
            <input
              id="article-title"
              className="form-control"
              value={filters.title}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  title: event.target.value,
                }))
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
                setFilters((current) => ({
                  ...current,
                  type: event.target.value,
                }))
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
            <label className="form-label" htmlFor="article-parent-id">
              Parent UUID
            </label>
            <input
              id="article-parent-id"
              className="form-control"
              value={filters.parentId}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  parentId: event.target.value,
                }))
              }
              placeholder="UUID only, not /api/articles/{id}"
              type="text"
            />
          </div>

          <div className="col-12 col-md-6 col-xl-2">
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
              {articleStatusOptions.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <label className="form-label" htmlFor="article-publication-status">
              Publication
            </label>
            <select
              id="article-publication-status"
              className="form-select"
              value={filters.publicationStatus}
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  publicationStatus: event.target.value,
                }))
              }
            >
              {publicationStatusOptions.map((option) => (
                <option key={option.value || 'all'} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 align-items-center mt-3">
          <button
            className="btn btn-outline-secondary"
            type="button"
            onClick={() => setFilters(initialFilters)}
          >
            Reset filters
          </button>
          <span className="small text-secondary">
            Results: {loading ? 'Loading...' : totalItems}
          </span>
        </div>
      </section>

      <section className="admin-panel overflow-hidden">
        {error ? (
          <div className="p-4">
            <div className="alert alert-danger mb-0" role="alert">
              {error}
            </div>
          </div>
        ) : null}

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th className="ps-4">Title</th>
                <th>Type</th>
                <th>Parent</th>
                <th>Status</th>
                <th>Publication</th>
                <th>Position</th>
                <th>Published</th>
                <th className="pe-4">IRI</th>
              </tr>
            </thead>
            <tbody>
              {articles.length === 0 && !loading ? (
                <tr>
                  <td className="px-4 py-4 text-secondary" colSpan={8}>
                    No articles matched the current filters.
                  </td>
                </tr>
              ) : null}

              {articles.map((article) => (
                <tr key={article['@id']}>
                  <td className="ps-4">
                    <div className="fw-semibold">{article.title}</div>
                    <div className="small text-secondary">
                      {article.slug || 'Slug will be generated by backend'}
                    </div>
                  </td>
                  <td>{article.type || 'Unknown'}</td>
                  <td className="small text-secondary">
                    {formatParent(article.parent)}
                  </td>
                  <td>{article.status ?? 'Not set'}</td>
                  <td>{article.publicationStatus ?? 'Not set'}</td>
                  <td>{article.position ?? 'Not set'}</td>
                  <td className="small text-secondary">
                    {formatDate(article.publishedAt)}
                  </td>
                  <td className="pe-4 small">
                    <code>{article['@id']}</code>
                  </td>
                </tr>
              ))}

              {loading ? (
                <tr>
                  <td className="px-4 py-4 text-secondary" colSpan={8}>
                    Loading articles...
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
