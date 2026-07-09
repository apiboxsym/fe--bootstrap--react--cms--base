import { useState } from 'react'
import { PlusLg } from 'react-bootstrap-icons'
import {
  addEntryToContainer,
  createDraftEntry,
  type DraftContainer,
  type DraftContainerType,
  type DraftScalarType,
  type DraftValue,
} from './jsonEditorDraft'
import { JsonEditorEntryRow } from './JsonEditorEntryRow'
import { IconButton } from '../IconButton'

type NewFieldType = DraftScalarType | DraftContainerType

const newFieldTypeOptions: { value: NewFieldType; label: string }[] = [
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Boolean' },
  { value: 'object', label: 'Object' },
  { value: 'array', label: 'Array' },
]

type JsonEditorEntryListProps = {
  container: DraftContainer
  mutate: (fn: (root: DraftValue) => DraftValue) => void
  /** Only meaningful for the outermost call (see `JsonEditorInline`) — never forwarded to nested `JsonEditorEntryList` renders inside `JsonEditorEntryRow`. */
  highlightKeys?: string[]
}

export function JsonEditorEntryList({ container, mutate, highlightKeys }: JsonEditorEntryListProps) {
  const [newKey, setNewKey] = useState('')
  const [newType, setNewType] = useState<NewFieldType>('string')

  const isObject = container.kind === 'object'
  const entries = isObject ? container.entries : container.items

  const keyCounts = isObject
    ? entries.reduce<Record<string, number>>((counts, entry) => {
        counts[entry.key] = (counts[entry.key] ?? 0) + 1
        return counts
      }, {})
    : {}

  function handleAdd() {
    const entry = createDraftEntry(isObject ? newKey : '', newType)
    mutate((root) => addEntryToContainer(root, container.id, entry))
    setNewKey('')
    setNewType('string')
  }

  return (
    <div className="admin-json-editor-entry-list">
      {entries.length === 0 ? <p className="text-secondary small mb-2">Empty {isObject ? 'object' : 'array'}.</p> : null}

      {entries.map((entry, index) => (
        <JsonEditorEntryRow
          key={entry.id}
          entry={entry}
          isArrayItem={!isObject}
          index={index}
          mutate={mutate}
          hasKeyError={isObject && (entry.key.trim() === '' || keyCounts[entry.key] > 1)}
          isHighlighted={isObject && Boolean(highlightKeys?.includes(entry.key))}
        />
      ))}

      <div className="admin-json-editor-add-row">
        {isObject ? (
          <input
            type="text"
            className="form-control form-control-sm admin-json-editor-row__key"
            placeholder="new key"
            value={newKey}
            onChange={(event) => setNewKey(event.target.value)}
          />
        ) : null}

        <select
          className="form-select form-select-sm admin-json-editor-row__type"
          value={newType}
          onChange={(event) => setNewType(event.target.value as NewFieldType)}
        >
          {newFieldTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <IconButton icon={PlusLg} label="Add field" className="btn btn-sm btn-outline-primary" onClick={handleAdd} />
      </div>
    </div>
  )
}
