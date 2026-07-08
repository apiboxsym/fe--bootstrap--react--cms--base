import { useEffect } from 'react'
import { listArticleSkins, type ArticleSkinType } from '../../shared/config/articleSkins'

type SkinPickerModalProps = {
  open: boolean
  type: ArticleSkinType
  selectedKey: string
  onSelect: (key: string) => void
  onClose: () => void
}

export function SkinPickerModal({ open, type, selectedKey, onSelect, onClose }: SkinPickerModalProps) {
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

  const skins = listArticleSkins(type)

  return (
    <div className="admin-feedback-backdrop" role="presentation" onClick={onClose}>
      <div
        className="admin-skin-picker-modal"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-skin-picker-modal__header">
          <span className="fw-semibold text-capitalize">Choose skin — {type}</span>
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={onClose}
          />
        </div>

        <div className="admin-skin-picker-modal__body">
          <div className="admin-skin-picker-grid">
            {skins.map((skin) => (
              <button
                key={skin.key}
                type="button"
                className={`admin-skin-picker-item${skin.key === selectedKey ? ' is-selected' : ''}`}
                onClick={() => {
                  onSelect(skin.key)
                  onClose()
                }}
              >
                <img
                  src={skin.screenshotUrl}
                  alt={`"${skin.label}" skin preview`}
                  className="admin-skin-picker-item__screenshot"
                />
                <span className="fw-semibold">{skin.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
