import test from 'node:test'
import assert from 'node:assert/strict'
import {
  appendItems,
  canReorder,
  ensureSingleMain,
  recalculatePositions,
  removeItemByClientId,
  reorderItems,
  setMainItem,
} from '../src/admin/components/media/mediaItemHelpers.ts'
import type { MediaItem, MediaItemStatus } from '../src/admin/components/media/mediaTypes.ts'

function buildItem(
  clientId: string,
  status: MediaItemStatus,
  overrides: Partial<MediaItem> = {},
): MediaItem {
  return {
    clientId,
    status,
    position: 0,
    isMain: false,
    description: '',
    filename: `${clientId}.png`,
    images: {},
    ...overrides,
  }
}

test('recalculatePositions assigns sequential positions from current order', () => {
  const items = [
    buildItem('a', 'ready', { position: 9 }),
    buildItem('b', 'ready', { position: 1 }),
  ]

  const result = recalculatePositions(items)

  assert.deepEqual(result.map((item) => item.position), [1, 2])
})

test('ensureSingleMain promotes the first eligible item when none is main', () => {
  const items = [
    buildItem('a', 'loading'),
    buildItem('b', 'ready'),
    buildItem('c', 'existing'),
  ]

  const result = ensureSingleMain(items)

  assert.equal(result.find((item) => item.clientId === 'b')?.isMain, true)
  assert.equal(result.find((item) => item.clientId === 'a')?.isMain, false)
  assert.equal(result.find((item) => item.clientId === 'c')?.isMain, false)
})

test('ensureSingleMain ignores loading and error items as main candidates', () => {
  const items = [
    buildItem('a', 'loading', { isMain: true }),
    buildItem('b', 'error'),
    buildItem('c', 'ready'),
  ]

  const result = ensureSingleMain(items)

  assert.equal(result.find((item) => item.clientId === 'c')?.isMain, true)
  assert.equal(result.find((item) => item.clientId === 'a')?.isMain, false)
})

test('ensureSingleMain keeps at most one main item', () => {
  const items = [
    buildItem('a', 'ready', { isMain: true }),
    buildItem('b', 'existing', { isMain: true }),
  ]

  const result = ensureSingleMain(items)

  assert.equal(result.filter((item) => item.isMain).length, 1)
  assert.equal(result.find((item) => item.clientId === 'a')?.isMain, true)
})

test('setMainItem does nothing for a loading or error item', () => {
  const items = [buildItem('a', 'loading'), buildItem('b', 'ready')]

  const result = setMainItem(items, 'a')

  assert.equal(result, items)
})

test('setMainItem switches main to the target eligible item', () => {
  const items = [
    buildItem('a', 'ready', { isMain: true }),
    buildItem('b', 'existing'),
  ]

  const result = setMainItem(items, 'b')

  assert.equal(result.find((item) => item.clientId === 'a')?.isMain, false)
  assert.equal(result.find((item) => item.clientId === 'b')?.isMain, true)
})

test('removeItemByClientId recalculates positions and reassigns main', () => {
  const items = [
    buildItem('a', 'ready', { isMain: true, position: 1 }),
    buildItem('b', 'existing', { position: 2 }),
    buildItem('c', 'existing', { position: 3 }),
  ]

  const result = removeItemByClientId(items, 'a')

  assert.equal(result.length, 2)
  assert.deepEqual(result.map((item) => item.position), [1, 2])
  assert.equal(result.find((item) => item.clientId === 'b')?.isMain, true)
})

test('reorderItems moves an item and recalculates positions', () => {
  const items = [
    buildItem('a', 'ready', { position: 1 }),
    buildItem('b', 'ready', { position: 2 }),
    buildItem('c', 'ready', { position: 3 }),
  ]

  const result = reorderItems(items, 'c', 'a')

  assert.deepEqual(
    result.map((item) => item.clientId),
    ['c', 'a', 'b'],
  )
  assert.deepEqual(result.map((item) => item.position), [1, 2, 3])
})

test('reorderItems returns the same array for unknown client ids', () => {
  const items = [buildItem('a', 'ready'), buildItem('b', 'ready')]

  const result = reorderItems(items, 'a', 'missing')

  assert.equal(result, items)
})

test('canReorder is false while any item is loading', () => {
  assert.equal(canReorder([buildItem('a', 'loading')]), false)
  assert.equal(canReorder([buildItem('a', 'ready')]), true)
})

test('appendItems enforces maxFiles and reports overflow', () => {
  const existing = [buildItem('a', 'existing')]
  const incoming = [buildItem('b', 'loading'), buildItem('c', 'loading')]

  const { items, overflow } = appendItems(existing, incoming, 2)

  assert.deepEqual(
    items.map((item) => item.clientId),
    ['a', 'b'],
  )
  assert.deepEqual(
    overflow.map((item) => item.clientId),
    ['c'],
  )
})

test('appendItems accepts all items when maxFiles is not set', () => {
  const { items, overflow } = appendItems([], [buildItem('a', 'loading'), buildItem('b', 'loading')])

  assert.equal(items.length, 2)
  assert.equal(overflow.length, 0)
})
