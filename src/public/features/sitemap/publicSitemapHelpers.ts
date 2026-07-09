import type { PublicSitemapEntry } from './publicSitemapApi'

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Every row from one `app:generate-sitemap` run shares the same `generatedAt` — the first present value stands for the whole batch. */
export function findGeneratedAt(entries: PublicSitemapEntry[]): string | undefined {
  return entries.find((entry) => Boolean(entry.generatedAt))?.generatedAt ?? undefined
}

/** Returns `undefined` for a missing/unparsable `generatedAt`, so callers can omit the line entirely. */
export function formatGeneratedAt(generatedAt?: string | null): string | undefined {
  if (!generatedAt) {
    return undefined
  }

  const date = new Date(generatedAt)
  if (Number.isNaN(date.getTime())) {
    return undefined
  }

  return dateFormatter.format(date)
}

export function sitemapIndentPx(lvl: number, stepPx = 20): number {
  return Math.max(0, lvl) * stepPx
}
