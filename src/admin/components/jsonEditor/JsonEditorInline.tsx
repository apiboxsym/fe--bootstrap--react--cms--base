import { useState } from 'react'
import { fromJson, toJson, validateDraft, type DraftValue, type JsonValue } from './jsonEditorDraft'
import { JsonEditorEntryList } from './JsonEditorEntryList'

export type JsonEditorInlineProps = {
  value: JsonValue
  onChange: (next: JsonValue) => void
  /** Fires on every edit so the host form can gate its own submit while the JSON is invalid. */
  onValidityChange?: (isValid: boolean) => void
  /** Top-level object keys to visually flag (e.g. groups a repair write just created) — not applied recursively to nested entries. */
  highlightKeys?: string[]
}

/**
 * Same editing engine as `JsonEditorModal` (shares `jsonEditorDraft.ts` and
 * `JsonEditorEntryList`), embedded directly in a host form instead of behind
 * a "Edit JSON…" modal — every edit updates the host's state live via
 * `onChange`, there is no separate local Save/Cancel (the host form's own
 * Save/Cancel already covers that). `JsonEditorModal` itself is unchanged
 * and still used for other cases (e.g. the Dashboard demo).
 */
export function JsonEditorInline({
  value,
  onChange,
  onValidityChange,
  highlightKeys,
}: JsonEditorInlineProps) {
  const [draft, setDraft] = useState<DraftValue>(() => {
    const root = fromJson(value)
    if (root.kind !== 'scalar') {
      root.collapsed = false
    }
    return root
  })

  function mutate(fn: (root: DraftValue) => DraftValue) {
    // Deliberately not the `setDraft(current => ...)` updater form — calling
    // the `onChange`/`onValidityChange` props (which update the host form's
    // own state) from inside a setState updater triggers React's "Cannot
    // update a component while rendering a different component" warning,
    // since updater functions run during React's render phase.
    const next = fn(draft)
    setDraft(next)
    onChange(toJson(next) as JsonValue)
    onValidityChange?.(validateDraft(next))
  }

  if (draft.kind === 'scalar') {
    return <p className="text-secondary mb-0">The edited value must be an object or an array.</p>
  }

  return (
    <div className="admin-json-editor-inline">
      <JsonEditorEntryList container={draft} mutate={mutate} highlightKeys={highlightKeys} />
    </div>
  )
}
