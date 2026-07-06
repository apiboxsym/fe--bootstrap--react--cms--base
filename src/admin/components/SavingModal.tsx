type SavingModalProps = {
  open: boolean
  text?: string
}

export function SavingModal({ open, text = 'Saving…' }: SavingModalProps) {
  if (!open) {
    return null
  }

  return (
    <div className="admin-feedback-backdrop" role="presentation">
      <div
        className="admin-feedback-modal admin-feedback-modal--saving"
        role="alertdialog"
        aria-modal="true"
        aria-busy="true"
      >
        <div className="admin-feedback-modal__body d-flex align-items-center gap-3">
          <span className="spinner-border" role="status" aria-hidden="true" />
          <span>{text}</span>
        </div>
      </div>
    </div>
  )
}
