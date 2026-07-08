import type { APIRequestContext } from '@playwright/test'
import { BACKEND_BASE_URL } from '../constants'

export type SeedArticle = {
  '@id': string
  id: string
  title: string
  slug: string
  type: string
}

/** Looks up a real backend article by slug — `null` if it doesn't exist (caller should `test.skip`). */
export async function findArticleBySlug(
  request: APIRequestContext,
  slug: string,
): Promise<SeedArticle | null> {
  const response = await request.get(
    `${BACKEND_BASE_URL}/api/articles?slug=${encodeURIComponent(slug)}`,
    { headers: { Accept: 'application/ld+json' } },
  )

  if (!response.ok()) {
    return null
  }

  const body = (await response.json()) as { member?: SeedArticle[] }
  return body.member?.[0] ?? null
}
