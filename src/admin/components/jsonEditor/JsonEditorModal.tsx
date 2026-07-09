import { useEffect, useState } from 'react'
import { CheckLg, XLg } from 'react-bootstrap-icons'
import { fromJson, toJson, validateDraft, type DraftValue, type JsonValue } from './jsonEditorDraft'
import { JsonEditorEntryList } from './JsonEditorEntryList'
import { IconButton } from '../IconButton'

export type JsonEditorModalProps = {
  open: boolean
  title?: string
  value: JsonValue
  onSave: (next: JsonValue) => void
  onCancel: () => void
}

export function JsonEditorModal({ open, title = 'Edit JSON', value, onSave, onCancel }: JsonEditorModalProps) {
  const [draft, setDraft] = useState<DraftValue | null>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    const root = fromJson(value)
    if (root.kind !== 'scalar') {
      root.collapsed = false
    }
    setDraft(root)
  }, [open, value])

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

  if (!open || !draft) {
    return null
  }

  function mutate(fn: (root: DraftValue) => DraftValue) {
    setDraft((current) => (current ? fn(current) : current))
  }

  const isValid = validateDraft(draft)

  function handleSave() {
    if (!draft || !validateDraft(draft)) {
      return
    }

    onSave(toJson(draft) as JsonValue)
  }

  return (
    <div className="admin-feedback-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="admin-json-editor-modal"
        role="dialog"
        aria-modal="true"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-json-editor-modal__header">
          <span className="fw-semibold">{title}</span>
          <button type="button" className="btn-close btn-close-white" aria-label="Close" onClick={onCancel} />
        </div>

        <div className="admin-json-editor-modal__body">
          {draft.kind === 'scalar' ? (
            <p className="text-secondary mb-0">The edited value must be an object or an array.</p>
          ) : (
            <JsonEditorEntryList container={draft} mutate={mutate} />
          )}
        </div>

        <div className="admin-json-editor-modal__footer">
          <IconButton icon={XLg} label="Cancel" className="btn btn-outline-secondary" onClick={onCancel} />
          <IconButton
            icon={CheckLg}
            label="Save"
            className="btn btn-dark"
            disabled={!isValid}
            onClick={handleSave}
          />
        </div>
      </div>
    </div>
  )
}
