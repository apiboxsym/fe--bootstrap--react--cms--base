import { useEffect } from 'react'

export type ConfirmModalVariant = 'danger' | 'primary'

type ConfirmModalProps = {
  open: boolean
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: ConfirmModalVariant
  onConfirm: () => void
  onCancel: () => void
}

const headerVariantClass: Record<ConfirmModalVariant, string> = {
  danger: 'is-error',
  primary: 'is-info',
}

const confirmButtonVariantClass: Record<ConfirmModalVariant, string> = {
  danger: 'btn-danger',
  primary: 'btn-dark',
}

/**
 * Bootstrap-native confirm dialog — replaces `window.confirm()` so
 * destructive actions match the rest of the admin UI instead of a native
 * browser dialog. Reuses `.admin-feedback-modal` (already styled for
 * `FeedbackModal`) rather than introducing a parallel set of classes.
 */
export function ConfirmModal({
  open,
  title = 'Confirm',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onCancel()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onCancel])

  if (!open) {
    return null
  }

  return (
    <div className="admin-feedback-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="admin-feedback-modal"
        role="alertdialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`admin-feedback-modal__header ${headerVariantClass[variant]}`}>
          <span className="fw-semibold">{title}</span>
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={onCancel}
          />
        </div>

        <div className="admin-feedback-modal__body">{message}</div>

        <div className="admin-feedback-modal__footer gap-2">
          <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${confirmButtonVariantClass[variant]}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
