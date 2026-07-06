import { useEffect } from 'react'

export type FeedbackType = 'success' | 'error' | 'warning' | 'info'

export type FeedbackMessage = {
  type: FeedbackType
  text: string
}

const feedbackTitles: Record<FeedbackType, string> = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Info',
}

type FeedbackModalProps = {
  message: FeedbackMessage | null
  onClose: () => void
}

export function FeedbackModal({ message, onClose }: FeedbackModalProps) {
  useEffect(() => {
    if (!message) {
      return
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [message, onClose])

  if (!message) {
    return null
  }

  return (
    <div className="admin-feedback-backdrop" role="presentation" onClick={onClose}>
      <div
        className="admin-feedback-modal"
        role="alertdialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`admin-feedback-modal__header is-${message.type}`}>
          <span className="fw-semibold">{feedbackTitles[message.type]}</span>
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        <div className="admin-feedback-modal__body">{message.text}</div>

        <div className="admin-feedback-modal__footer">
          <button type="button" className="btn btn-dark" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
