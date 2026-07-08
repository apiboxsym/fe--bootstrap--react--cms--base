const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

/** Returns `undefined` for a missing/unparsable `publishedAt`, so callers can omit the date line entirely. */
export function formatPublishedDate(publishedAt?: string | null): string | undefined {
  if (!publishedAt) {
    return undefined
  }

  const date = new Date(publishedAt)
  if (Number.isNaN(date.getTime())) {
    return undefined
  }

  return dateFormatter.format(date)
}
