export type JsonPrimitive = string | number | boolean | null
export type JsonObject = { [key: string]: JsonValue }
export type JsonArray = JsonValue[]
export type JsonValue = JsonPrimitive | JsonObject | JsonArray

export type DraftScalarType = 'string' | 'number' | 'boolean'
export type DraftContainerType = 'object' | 'array'

export type DraftScalar = {
  kind: 'scalar'
  type: DraftScalarType
  text: string
  isNull: boolean
}

export type DraftObject = {
  kind: 'object'
  id: string
  collapsed: boolean
  entries: DraftEntry[]
}

export type DraftArray = {
  kind: 'array'
  id: string
  collapsed: boolean
  items: DraftEntry[]
}

export type DraftContainer = DraftObject | DraftArray

export type DraftValue = DraftScalar | DraftContainer

export type DraftEntry = {
  id: string
  /** Object property name; unused (display-only positional index instead) for array items. */
  key: string
  value: DraftValue
}

let idCounter = 0

export function createDraftId(): string {
  idCounter += 1
  return `json-draft-${idCounter}-${Math.random().toString(36).slice(2, 8)}`
}

function isPlainObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function scalarFromJson(value: JsonPrimitive): DraftScalar {
  if (value === null) {
    return { kind: 'scalar', type: 'string', text: '', isNull: true }
  }

  if (typeof value === 'number') {
    return { kind: 'scalar', type: 'number', text: String(value), isNull: false }
  }

  if (typeof value === 'boolean') {
    return { kind: 'scalar', type: 'boolean', text: value ? 'true' : 'false', isNull: false }
  }

  return { kind: 'scalar', type: 'string', text: value, isNull: false }
}

/** Nested containers default `collapsed: true`; the caller is responsible for expanding the root. */
export function fromJson(value: JsonValue): DraftValue {
  if (Array.isArray(value)) {
    return {
      kind: 'array',
      id: createDraftId(),
      collapsed: true,
      items: value.map((item) => ({ id: createDraftId(), key: '', value: fromJson(item) })),
    }
  }

  if (isPlainObject(value)) {
    return {
      kind: 'object',
      id: createDraftId(),
      collapsed: true,
      entries: Object.entries(value).map(([key, entryValue]) => ({
        id: createDraftId(),
        key,
        value: fromJson(entryValue),
      })),
    }
  }

  return scalarFromJson(value as JsonPrimitive)
}

export function toJson(value: DraftValue): JsonValue {
  if (value.kind === 'scalar') {
    if (value.isNull) {
      return null
    }

    if (value.type === 'number') {
      return Number(value.text)
    }

    if (value.type === 'boolean') {
      return value.text === 'true'
    }

    return value.text
  }

  if (value.kind === 'array') {
    return value.items.map((item) => toJson(item.value))
  }

  const result: JsonObject = {}
  for (const entry of value.entries) {
    result[entry.key] = toJson(entry.value)
  }
  return result
}

/** New containers start expanded (`collapsed: false`) — you just created it to fill it in. */
export function createDefaultValueForType(type: DraftScalarType | DraftContainerType): DraftValue {
  if (type === 'object') {
    return { kind: 'object', id: createDraftId(), collapsed: false, entries: [] }
  }

  if (type === 'array') {
    return { kind: 'array', id: createDraftId(), collapsed: false, items: [] }
  }

  return { kind: 'scalar', type, text: type === 'boolean' ? 'false' : '', isNull: false }
}

export function createDraftEntry(key: string, type: DraftScalarType | DraftContainerType): DraftEntry {
  return { id: createDraftId(), key, value: createDefaultValueForType(type) }
}

/**
 * `true` when every object key in the tree is non-empty and unique among its
 * siblings, and every `number`-typed scalar (not `null`) holds parseable text.
 */
export function validateDraft(value: DraftValue): boolean {
  if (value.kind === 'scalar') {
    if (value.isNull) {
      return true
    }

    if (value.type === 'number') {
      return value.text.trim() !== '' && Number.isFinite(Number(value.text))
    }

    return true
  }

  if (value.kind === 'array') {
    return value.items.every((item) => validateDraft(item.value))
  }

  const keys = value.entries.map((entry) => entry.key)
  const hasEmptyKey = keys.some((key) => key.trim() === '')
  const hasDuplicateKey = new Set(keys).size !== keys.length

  if (hasEmptyKey || hasDuplicateKey) {
    return false
  }

  return value.entries.every((entry) => validateDraft(entry.value))
}

/** Recursively finds the entry with `entryId` anywhere in the tree and replaces it via `updater`. */
export function updateEntryById(
  root: DraftValue,
  entryId: string,
  updater: (entry: DraftEntry) => DraftEntry,
): DraftValue {
  if (root.kind === 'scalar') {
    return root
  }

  if (root.kind === 'array') {
    return {
      ...root,
      items: root.items.map((entry) =>
        entry.id === entryId ? updater(entry) : { ...entry, value: updateEntryById(entry.value, entryId, updater) },
      ),
    }
  }

  return {
    ...root,
    entries: root.entries.map((entry) =>
      entry.id === entryId ? updater(entry) : { ...entry, value: updateEntryById(entry.value, entryId, updater) },
    ),
  }
}

/** Recursively removes the entry with `entryId` from whichever container holds it. */
export function removeEntryById(root: DraftValue, entryId: string): DraftValue {
  if (root.kind === 'scalar') {
    return root
  }

  if (root.kind === 'array') {
    return {
      ...root,
      items: root.items
        .filter((entry) => entry.id !== entryId)
        .map((entry) => ({ ...entry, value: removeEntryById(entry.value, entryId) })),
    }
  }

  return {
    ...root,
    entries: root.entries
      .filter((entry) => entry.id !== entryId)
      .map((entry) => ({ ...entry, value: removeEntryById(entry.value, entryId) })),
  }
}

/** Recursively finds the container with `containerId` and appends `newEntry` to it. */
export function addEntryToContainer(root: DraftValue, containerId: string, newEntry: DraftEntry): DraftValue {
  if (root.kind === 'scalar') {
    return root
  }

  if (root.kind === 'array') {
    if (root.id === containerId) {
      return { ...root, items: [...root.items, newEntry] }
    }

    return {
      ...root,
      items: root.items.map((entry) => ({
        ...entry,
        value: addEntryToContainer(entry.value, containerId, newEntry),
      })),
    }
  }

  if (root.id === containerId) {
    return { ...root, entries: [...root.entries, newEntry] }
  }

  return {
    ...root,
    entries: root.entries.map((entry) => ({
      ...entry,
      value: addEntryToContainer(entry.value, containerId, newEntry),
    })),
  }
}

/** Recursively finds the container with `containerId` and flips its `collapsed` flag. */
export function toggleCollapsed(root: DraftValue, containerId: string): DraftValue {
  if (root.kind === 'scalar') {
    return root
  }

  if (root.id === containerId) {
    return { ...root, collapsed: !root.collapsed }
  }

  if (root.kind === 'array') {
    return {
      ...root,
      items: root.items.map((entry) => ({ ...entry, value: toggleCollapsed(entry.value, containerId) })),
    }
  }

  return {
    ...root,
    entries: root.entries.map((entry) => ({ ...entry, value: toggleCollapsed(entry.value, containerId) })),
  }
}
