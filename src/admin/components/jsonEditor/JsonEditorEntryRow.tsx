import { useState } from 'react'
import { Trash } from 'react-bootstrap-icons'
import {
  removeEntryById,
  toggleCollapsed,
  updateEntryById,
  type DraftEntry,
  type DraftScalarType,
  type DraftValue,
} from './jsonEditorDraft'
import { JsonEditorEntryList } from './JsonEditorEntryList'
import { ConfirmModal } from '../ConfirmModal'
import { IconButton } from '../IconButton'

const scalarTypeOptions: { value: DraftScalarType; label: string }[] = [
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Boolean' },
]

function hasNestedContent(value: DraftValue): boolean {
  if (value.kind === 'object') {
    return value.entries.length > 0
  }

  if (value.kind === 'array') {
    return value.items.length > 0
  }

  return false
}

function buildDeleteConfirmMessage(entry: DraftEntry, isArrayItem: boolean, index: number): string {
  const label = isArrayItem ? `item [${index}]` : `field "${entry.key || '(empty key)'}"`

  return hasNestedContent(entry.value)
    ? `Delete ${label}? This will also remove its nested fields.`
    : `Delete ${label}?`
}

type JsonEditorEntryRowProps = {
  entry: DraftEntry
  isArrayItem: boolean
  index: number
  mutate: (fn: (root: DraftValue) => DraftValue) => void
  /** Object entries only: `true` when this key is empty or duplicates a sibling key. */
  hasKeyError?: boolean
  /** Visually flags this row (e.g. a group a repair write just created) — never applied to its own nested children. */
  isHighlighted?: boolean
}

export function JsonEditorEntryRow({
  entry,
  isArrayItem,
  index,
  mutate,
  hasKeyError = false,
  isHighlighted = false,
}: JsonEditorEntryRowProps) {
  const { value } = entry
  const [confirmOpen, setConfirmOpen] = useState(false)

  function handleConfirmRemove() {
    setConfirmOpen(false)
    mutate((root) => removeEntryById(root, entry.id))
  }

  function handleKeyChange(nextKey: string) {
    mutate((root) => updateEntryById(root, entry.id, (current) => ({ ...current, key: nextKey })))
  }

  return (
    <div className={`admin-json-editor-row${isHighlighted ? ' admin-json-editor-row--highlight' : ''}`}>
      <div className="admin-json-editor-row__main">
        {isHighlighted ? <span className="badge bg-warning text-dark">New</span> : null}

        {value.kind !== 'scalar' ? (
          <button
            type="button"
            className="admin-json-editor-row__toggle"
            aria-label={value.collapsed ? 'Expand' : 'Collapse'}
            onClick={() => mutate((root) => toggleCollapsed(root, value.id))}
          >
            {value.collapsed ? '▸' : '▾'}
          </button>
        ) : (
          <span className="admin-json-editor-row__toggle-spacer" />
        )}

        {isArrayItem ? (
          <span className="admin-json-editor-row__index">{index}</span>
        ) : (
          <div className="admin-json-editor-row__key-wrap">
            <input
              type="text"
              className={`form-control form-control-sm admin-json-editor-row__key${hasKeyError ? ' is-invalid' : ''}`}
              placeholder="key"
              value={entry.key}
              onChange={(event) => handleKeyChange(event.target.value)}
            />
            {hasKeyError ? (
              <div className="invalid-feedback d-block small mb-0">Key must be unique and non-empty.</div>
            ) : null}
          </div>
        )}

        {value.kind === 'scalar' ? (
          <JsonEditorScalarInput entryId={entry.id} value={value} mutate={mutate} />
        ) : (
          <span className="text-secondary small">
            {value.kind === 'object' ? 'Object' : 'Array'}
            {value.kind === 'object' ? ` (${value.entries.length})` : ` (${value.items.length})`}
          </span>
        )}

        <IconButton
          icon={Trash}
          label="Delete"
          className="btn btn-sm btn-outline-danger admin-json-editor-row__delete"
          onClick={() => setConfirmOpen(true)}
        />
      </div>

      {value.kind !== 'scalar' && !value.collapsed ? (
        <div className="admin-json-editor-row__children">
          <JsonEditorEntryList container={value} mutate={mutate} />
        </div>
      ) : null}

      <ConfirmModal
        open={confirmOpen}
        title="Delete field"
        message={buildDeleteConfirmMessage(entry, isArrayItem, index)}
        confirmLabel="Delete"
        variant="danger"
        onConfirm={handleConfirmRemove}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}

function JsonEditorScalarInput({
  entryId,
  value,
  mutate,
}: {
  entryId: string
  value: Extract<DraftValue, { kind: 'scalar' }>
  mutate: (fn: (root: DraftValue) => DraftValue) => void
}) {
  function setType(nextType: DraftScalarType) {
    mutate((root) =>
      updateEntryById(root, entryId, (entry) =>
        entry.value.kind === 'scalar' ? { ...entry, value: { ...entry.value, type: nextType } } : entry,
      ),
    )
  }

  function setText(nextText: string) {
    mutate((root) =>
      updateEntryById(root, entryId, (entry) =>
        entry.value.kind === 'scalar' ? { ...entry, value: { ...entry.value, text: nextText } } : entry,
      ),
    )
  }

  function setIsNull(nextIsNull: boolean) {
    mutate((root) =>
      updateEntryById(root, entryId, (entry) =>
        entry.value.kind === 'scalar' ? { ...entry, value: { ...entry.value, isNull: nextIsNull } } : entry,
      ),
    )
  }

  const hasNumberError =
    value.type === 'number' && !value.isNull && (value.text.trim() === '' || !Number.isFinite(Number(value.text)))

  return (
    <div className="admin-json-editor-row__value">
      <div className="admin-json-editor-row__value-inputs">
        <select
          className="form-select form-select-sm admin-json-editor-row__type"
          value={value.type}
          onChange={(event) => setType(event.target.value as DraftScalarType)}
          disabled={value.isNull}
        >
          {scalarTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {value.type === 'boolean' ? (
          <input
            type="checkbox"
            className="form-check-input admin-json-editor-row__checkbox"
            checked={value.text === 'true'}
            disabled={value.isNull}
            onChange={(event) => setText(event.target.checked ? 'true' : 'false')}
          />
        ) : (
          <input
            type="text"
            className={`form-control form-control-sm admin-json-editor-row__text${hasNumberError ? ' is-invalid' : ''}`}
            value={value.text}
            disabled={value.isNull}
            placeholder={value.type === 'number' ? '0' : 'value'}
            onChange={(event) => setText(event.target.value)}
          />
        )}

        <label className="admin-json-editor-row__null form-check">
          <input
            type="checkbox"
            className="form-check-input"
            checked={value.isNull}
            onChange={(event) => setIsNull(event.target.checked)}
          />
          <span className="form-check-label small">null</span>
        </label>
      </div>

      {hasNumberError ? <div className="invalid-feedback d-block small mb-0">Enter a valid number.</div> : null}
    </div>
  )
}
