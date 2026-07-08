import { useEffect } from 'react'
import { articleStatusOptions } from '../features/articles/articleFormTypes'

type ArticlesBulkActionsModalProps = {
  open: boolean
  selectedCount: number
  bulkStatus: string
  onBulkStatusChange: (value: string) => void
  onApplyStatus: () => void
  onRequestDelete: () => void
  changingStatus: boolean
  onClose: () => void
}

export function ArticlesBulkActionsModal({
  open,
  selectedCount,
  bulkStatus,
  onBulkStatusChange,
  onApplyStatus,
  onRequestDelete,
  changingStatus,
  onClose,
}: ArticlesBulkActionsModalProps) {
  useEffect(() => {
    if (!open) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  if (!open) {
    return null
  }

  return (
    <div className="admin-feedback-backdrop" role="presentation" onClick={onClose}>
      <div
        className="admin-feedback-modal"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-feedback-modal__header is-info">
          <span className="fw-semibold">
            Actions — {selectedCount} selected
          </span>
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        <div className="admin-feedback-modal__body d-grid gap-3">
          <div>
            <label className="form-label" htmlFor="bulk-status-select">
              Change status to
            </label>
            <div className="d-flex gap-2">
              <select
                id="bulk-status-select"
                className="form-select"
                value={bulkStatus}
                onChange={(event) => onBulkStatusChange(event.target.value)}
                disabled={changingStatus}
              >
                {articleStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn btn-dark text-nowrap"
                onClick={onApplyStatus}
                disabled={changingStatus}
              >
                {changingStatus ? 'Applying...' : 'Apply'}
              </button>
            </div>
          </div>

          <hr className="my-1" />

          <div>
            <div className="form-label mb-2">Delete</div>
            <button
              type="button"
              className="btn btn-outline-danger w-100"
              onClick={onRequestDelete}
            >
              Delete selected
            </button>
          </div>
        </div>

        <div className="admin-feedback-modal__footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
