import test from 'node:test'
import assert from 'node:assert/strict'
import {
  addEntryToContainer,
  createDraftEntry,
  fromJson,
  removeEntryById,
  toggleCollapsed,
  toJson,
  updateEntryById,
  validateDraft,
  type DraftContainer,
  type DraftValue,
} from '../src/admin/components/jsonEditor/jsonEditorDraft.ts'

test('fromJson/toJson round-trips a mixed object', () => {
  const source = {
    title: 'Hello',
    count: 3,
    active: true,
    accent: null,
    nested: { a: 1, b: 'two' },
    list: [1, 'two', false, null],
  }

  const draft = fromJson(source)
  assert.deepEqual(toJson(draft), source)
})

test('fromJson marks nested containers collapsed by default', () => {
  const draft = fromJson({ nested: { a: 1 } })
  assert.equal(draft.kind, 'object')
  const nestedEntry = draft.kind === 'object' ? draft.entries[0] : undefined
  assert.equal(nestedEntry?.value.kind, 'object')
  assert.equal(nestedEntry?.value.kind === 'object' ? nestedEntry.value.collapsed : undefined, true)
})

test('createDraftEntry for a new object/array starts expanded', () => {
  const objectEntry = createDraftEntry('key', 'object')
  assert.equal(objectEntry.value.kind === 'object' ? objectEntry.value.collapsed : undefined, false)

  const arrayEntry = createDraftEntry('key', 'array')
  assert.equal(arrayEntry.value.kind === 'array' ? arrayEntry.value.collapsed : undefined, false)
})

test('validateDraft rejects an empty object key', () => {
  const draft = fromJson({ a: 1 })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return
  draft.entries[0].key = ''
  assert.equal(validateDraft(draft), false)
})

test('validateDraft rejects duplicate sibling object keys', () => {
  const draft = fromJson({ a: 1, b: 2 })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return
  draft.entries[1].key = 'a'
  assert.equal(validateDraft(draft), false)
})

test('validateDraft rejects unparsable number text unless null', () => {
  const draft = fromJson({ n: 1 })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return
  const scalar = draft.entries[0].value
  assert.equal(scalar.kind, 'scalar')
  if (scalar.kind !== 'scalar') return

  scalar.text = 'not-a-number'
  assert.equal(validateDraft(draft), false)

  scalar.isNull = true
  assert.equal(validateDraft(draft), true)
})

test('validateDraft recurses into nested objects and arrays', () => {
  const draft = fromJson({ nested: { a: 1 }, list: [{ b: 2 }] })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return

  const nested = draft.entries[0].value
  assert.equal(nested.kind, 'object')
  if (nested.kind === 'object') {
    nested.entries[0].key = ''
  }
  assert.equal(validateDraft(draft), false)
})

test('updateEntryById replaces a deeply nested entry without disturbing siblings', () => {
  const draft = fromJson({ a: 1, nested: { b: 2, c: 3 } })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return

  const nestedId = draft.entries[1].value.kind === 'object' ? draft.entries[1].value.entries[0].id : ''
  const next = updateEntryById(draft, nestedId, (entry) => ({ ...entry, key: 'renamed' }))

  assert.deepEqual(toJson(next), { a: 1, nested: { renamed: 2, c: 3 } })
})

test('removeEntryById removes only the targeted entry', () => {
  const draft = fromJson({ a: 1, b: 2, nested: { c: 3 } })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return

  const targetId = draft.entries[0].id
  const next = removeEntryById(draft, targetId)

  assert.deepEqual(toJson(next), { b: 2, nested: { c: 3 } })
})

test('addEntryToContainer appends to the targeted nested container only', () => {
  const draft = fromJson({ nested: {} })
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return

  const nestedContainer = draft.entries[0].value as DraftContainer
  const newEntry = createDraftEntry('added', 'string')
  const next = addEntryToContainer(draft, nestedContainer.id, newEntry)

  assert.deepEqual(toJson(next), { nested: { added: '' } })
})

test('addEntryToContainer appends to the root container when targeted directly', () => {
  const draft = fromJson({})
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return

  const newEntry = createDraftEntry('key', 'number')
  const next = addEntryToContainer(draft, draft.id, newEntry)

  assert.deepEqual(toJson(next), { key: 0 })
})

test('toggleCollapsed flips only the targeted container', () => {
  const draft = fromJson({ nested: { a: 1 } }) as DraftValue
  assert.equal(draft.kind, 'object')
  if (draft.kind !== 'object') return

  const nestedContainer = draft.entries[0].value as DraftContainer
  assert.equal(nestedContainer.collapsed, true)

  const next = toggleCollapsed(draft, nestedContainer.id)
  const nextNested = next.kind === 'object' ? next.entries[0].value : undefined
  assert.equal(nextNested?.kind === 'object' ? nextNested.collapsed : undefined, false)
})

test('array items round-trip in insertion order with mixed scalar types', () => {
  const source = { list: ['a', 2, true, null] }
  const draft = fromJson(source)
  assert.deepEqual(toJson(draft), source)
})
