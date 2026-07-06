import type { MediaItem } from './mediaTypes'

export function createClientId(): string {
  return crypto.randomUUID()
}

export function isEligibleForMain(item: MediaItem): boolean {
  return item.status === 'ready' || item.status === 'existing'
}

export function canReorder(items: MediaItem[]): boolean {
  return !items.some((item) => item.status === 'loading')
}

export function recalculatePositions(items: MediaItem[]): MediaItem[] {
  return items.map((item, index) => ({ ...item, position: index + 1 }))
}

export function ensureSingleMain(items: MediaItem[]): MediaItem[] {
  const currentMain = items.find((item) => item.isMain && isEligibleForMain(item))
  const fallbackMain = currentMain ?? items.find(isEligibleForMain)

  return items.map((item) => ({
    ...item,
    isMain: fallbackMain !== undefined && item.clientId === fallbackMain.clientId,
  }))
}

export function setMainItem(items: MediaItem[], clientId: string): MediaItem[] {
  const target = items.find((item) => item.clientId === clientId)
  if (!target || !isEligibleForMain(target)) {
    return items
  }

  return items.map((item) => ({
    ...item,
    isMain: item.clientId === clientId,
  }))
}

export function updateDescription(
  items: MediaItem[],
  clientId: string,
  description: string,
): MediaItem[] {
  return items.map((item) =>
    item.clientId === clientId ? { ...item, description } : item,
  )
}

export function patchItem(
  items: MediaItem[],
  clientId: string,
  patch: Partial<MediaItem>,
): MediaItem[] {
  return items.map((item) =>
    item.clientId === clientId ? { ...item, ...patch } : item,
  )
}

export function removeItemByClientId(
  items: MediaItem[],
  clientId: string,
): MediaItem[] {
  const remaining = items.filter((item) => item.clientId !== clientId)
  return ensureSingleMain(recalculatePositions(remaining))
}

export function reorderItems(
  items: MediaItem[],
  fromClientId: string,
  toClientId: string,
): MediaItem[] {
  if (fromClientId === toClientId) {
    return items
  }

  const fromIndex = items.findIndex((item) => item.clientId === fromClientId)
  const toIndex = items.findIndex((item) => item.clientId === toClientId)

  if (fromIndex === -1 || toIndex === -1) {
    return items
  }

  const next = [...items]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)

  return recalculatePositions(next)
}

export function appendItems(
  items: MediaItem[],
  newItems: MediaItem[],
  maxFiles?: number,
): { items: MediaItem[]; overflow: MediaItem[] } {
  if (maxFiles === undefined) {
    return {
      items: ensureSingleMain(recalculatePositions([...items, ...newItems])),
      overflow: [],
    }
  }

  const availableSlots = Math.max(0, maxFiles - items.length)
  const accepted = newItems.slice(0, availableSlots)
  const overflow = newItems.slice(availableSlots)

  return {
    items: ensureSingleMain(recalculatePositions([...items, ...accepted])),
    overflow,
  }
}
