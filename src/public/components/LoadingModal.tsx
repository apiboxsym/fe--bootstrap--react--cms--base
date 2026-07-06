type LoadingModalProps = {
  open: boolean
  text?: string
}

export function LoadingModal({ open, text = 'Loading…' }: LoadingModalProps) {
  if (!open) {
    return null
  }

  return (
    <div className="public-loading-backdrop" role="presentation">
      <div
        className="public-loading-modal"
        role="alertdialog"
        aria-modal="true"
        aria-busy="true"
      >
        <span className="spinner-border" role="status" aria-hidden="true" />
        <span>{text}</span>
      </div>
    </div>
  )
}
