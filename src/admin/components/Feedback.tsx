import { FeedbackModal, type FeedbackMessage } from './FeedbackModal'

type FeedbackProps = {
  message: FeedbackMessage | null
  onClose: () => void
}

const bootstrapVariantByType: Record<FeedbackMessage['type'], string> = {
  success: 'success',
  error: 'danger',
  warning: 'warning',
  info: 'info',
}

export function Feedback({ message, onClose }: FeedbackProps) {
  if (!message) {
    return null
  }

  if (message.type === 'error') {
    return <FeedbackModal message={message} onClose={onClose} />
  }

  return (
    <div
      className={`alert alert-${bootstrapVariantByType[message.type]} d-flex justify-content-between align-items-start gap-2`}
      role="alert"
    >
      <div className="admin-feedback-block__text">{message.text}</div>
      <button
        type="button"
        className="btn-close"
        aria-label="Close"
        onClick={onClose}
      />
    </div>
  )
}
