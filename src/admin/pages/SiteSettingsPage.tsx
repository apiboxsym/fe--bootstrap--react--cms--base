import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { createSiteSettingsApi, type SiteSettingRecord } from '../features/siteSettings/siteSettingsApi'
import {
  isProtectedSiteSetting,
  normalizeSiteSettingData,
  summarizeData,
} from '../features/siteSettings/siteSettingFormTypes'
import { useAdminAuth } from '../auth/useAdminAuth'
import { useAdminApiErrorHandler } from '../auth/useAdminApiErrorHandler'
import { Feedback } from '../components/Feedback'
import { ConfirmModal } from '../components/ConfirmModal'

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

function resolveId(record: SiteSettingRecord): string | undefined {
  return record.id ?? record['@id'].split('/').pop()
}

export function SiteSettingsPage() {
  const { token } = useAdminAuth()
  const handleApiError = useAdminApiErrorHandler()
  const siteSettingsApi = useMemo(() => createSiteSettingsApi(), [])
  const location = useLocation()
  const navigate = useNavigate()

  const [records, setRecords] = useState<SiteSettingRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string>()
  const [notice, setNotice] = useState<string>()
  const [reloadNonce, setReloadNonce] = useState(0)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [titleFilter, setTitleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [pendingDeleteTargets, setPendingDeleteTargets] = useState<SiteSettingRecord[] | null>(null)

  useEffect(() => {
    const locationNotice = location.state?.notice

    if (typeof locationNotice !== 'string' || !locationNotice.trim()) {
      return
    }

    setNotice(locationNotice)
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  useEffect(() => {
    if (!token) {
      setRecords([])
      setError('Admin session is missing a bearer token.')
      return
    }

    let cancelled = false
    setLoading(true)
    setError(undefined)

    siteSettingsApi
      .getCollection(token)
      .then((collection) => {
        if (cancelled) {
          return
        }

        setRecords(collection.member)
        setSelectedIds([])
      })
      .catch((loadError: unknown) => {
        if (cancelled) {
          return
        }

        setRecords([])
        const message = handleApiError(loadError, 'Failed to load site settings.')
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
  }, [handleApiError, reloadNonce, siteSettingsApi, token])

  const visibleRecords = records.filter((record) => {
    const matchesTitle = !titleFilter.trim() || record.title.toLowerCase().includes(titleFilter.trim().toLowerCase())
    const matchesStatus = !statusFilter || String(record.status ?? '') === statusFilter
    return matchesTitle && matchesStatus
  })

  const selectableIds = visibleRecords
    .filter((record) => !isProtectedSiteSetting(record.title))
    .map((record) => record['@id'])
  const allSelectableSelected =
    selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id))

  function requestDelete(targetRecords: SiteSettingRecord[]) {
    if (targetRecords.length === 0) {
      return
    }

    setPendingDeleteTargets(targetRecords)
  }

  async function deleteRecords(targetRecords: SiteSettingRecord[]) {
    if (!token || targetRecords.length === 0 || deleting) {
      return
    }

    setDeleting(true)
    setError(undefined)

    try {
      for (const record of targetRecords) {
        await siteSettingsApi.remove(token, record['@id'])
      }

      setSelectedIds([])
      setReloadNonce((current) => current + 1)
    } catch (deleteError) {
      const message = handleApiError(deleteError, 'Failed to delete selected site settings.')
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
      await deleteRecords(targets)
    }
  }

  return (
    <div className="d-grid gap-4">
      <section className="admin-panel p-4 p-lg-5">
        <div className="d-flex flex-column flex-xl-row gap-3 justify-content-between align-items-xl-end">
          <div>
            <p className="text-uppercase small text-secondary mb-2">Site Settings</p>
            <h2 className="h3 mb-2">Configuration records</h2>
            <p className="text-secondary mb-0">
              Each row is one DB record (`title`/`data`). The `site` record feeds the live public and
              admin apps at bootstrap — it's protected from deletion here.
            </p>
          </div>

          <div className="d-flex gap-2 align-items-start">
            <Link className="btn btn-dark" to="/site-settings/create">
              New setting
            </Link>
          </div>
        </div>
      </section>

      <section className="admin-panel p-4 pb-4">
        <Feedback
          message={notice ? { type: 'success', text: notice } : null}
          onClose={() => setNotice(undefined)}
        />

        <div className="row g-3">
          <div className="col-12 col-md-6 col-xl-4">
            <label className="form-label" htmlFor="site-setting-title">
              Title
            </label>
            <input
              id="site-setting-title"
              className="form-control"
              value={titleFilter}
              onChange={(event) => setTitleFilter(event.target.value)}
              placeholder="Search by title"
              type="text"
            />
          </div>

          <div className="col-12 col-md-6 col-xl-3">
            <label className="form-label" htmlFor="site-setting-status">
              Status
            </label>
            <select
              id="site-setting-status"
              className="form-select"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              {statusOptions.map((option) => (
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
            onClick={() => {
              setTitleFilter('')
              setStatusFilter('')
            }}
          >
            Reset filters
          </button>
          <span className="small text-secondary">
            Results: {loading ? 'Loading...' : visibleRecords.length}
          </span>
        </div>
      </section>

      <section className="admin-panel">
        {error ? (
          <div className="p-4">
            <Feedback message={{ type: 'error', text: error }} onClose={() => setError(undefined)} />
          </div>
        ) : null}

        <div className="table-responsive">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th className="ps-4">
                  <input
                    type="checkbox"
                    checked={allSelectableSelected}
                    disabled={selectableIds.length === 0}
                    onChange={(event) =>
                      setSelectedIds(event.target.checked ? selectableIds : [])
                    }
                  />
                </th>
                <th>Title</th>
                <th>Data</th>
                <th>Status</th>
                <th>Updated</th>
                <th className="pe-4 text-end">
                  <button
                    className="btn btn-sm btn-outline-secondary me-2"
                    type="button"
                    disabled={loading || deleting}
                    onClick={() => setReloadNonce((current) => current + 1)}
                  >
                    Refresh
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger"
                    type="button"
                    disabled={selectedIds.length === 0 || deleting || loading}
                    onClick={() =>
                      requestDelete(records.filter((record) => selectedIds.includes(record['@id'])))
                    }
                  >
                    Delete selected
                  </button>
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRecords.length === 0 && !loading ? (
                <tr>
                  <td className="px-4 py-4 text-secondary" colSpan={6}>
                    No site settings matched the current filters.
                  </td>
                </tr>
              ) : null}

              {visibleRecords.map((record) => {
                const id = resolveId(record)
                const protectedRecord = isProtectedSiteSetting(record.title)

                return (
                  <tr key={record['@id']}>
                    <td className="ps-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(record['@id'])}
                        disabled={protectedRecord}
                        title={protectedRecord ? 'The "site" record cannot be deleted.' : undefined}
                        onChange={(event) =>
                          setSelectedIds((current) =>
                            event.target.checked
                              ? [...current, record['@id']]
                              : current.filter((selectedId) => selectedId !== record['@id']),
                          )
                        }
                      />
                    </td>
                    <td>
                      {id ? (
                        <Link className="text-decoration-none fw-semibold" to={`/site-settings/${id}`}>
                          {record.title}
                        </Link>
                      ) : (
                        <span className="fw-semibold">{record.title}</span>
                      )}
                      {protectedRecord ? (
                        <div className="small text-secondary">Feeds the live site at bootstrap</div>
                      ) : null}
                    </td>
                    <td className="small text-secondary">
                      {summarizeData(normalizeSiteSettingData(record.data))}
                    </td>
                    <td>{statusLabels[record.status ?? 0] ?? 'Not set'}</td>
                    <td className="small text-secondary">{formatDate(record.updatedAt)}</td>
                    <td className="pe-4">
                      <div className="d-flex justify-content-end flex-wrap gap-2">
                        {id ? (
                          <Link className="btn btn-sm btn-outline-secondary" to={`/site-settings/${id}`}>
                            Edit
                          </Link>
                        ) : null}

                        <button
                          className="btn btn-sm btn-outline-danger"
                          type="button"
                          disabled={deleting || loading || protectedRecord}
                          title={protectedRecord ? 'The "site" record cannot be deleted.' : undefined}
                          onClick={() => requestDelete([record])}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}

              {loading ? (
                <tr>
                  <td className="px-4 py-4 text-secondary" colSpan={6}>
                    Loading site settings...
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        open={pendingDeleteTargets !== null}
        title="Delete site settings"
        message={
          pendingDeleteTargets
            ? `Permanently delete ${pendingDeleteTargets.length} selected site setting${pendingDeleteTargets.length === 1 ? '' : 's'}? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDeleteTargets(null)}
      />
    </div>
  )
}
