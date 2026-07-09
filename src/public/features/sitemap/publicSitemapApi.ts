import { createHttpClient } from '../../../shared/api/httpClient.ts'
import { getAppEnv } from '../../../shared/config/env.ts'

export type PublicSitemapEntry = {
  id: string
  title: string
  loc: string
  lvl: number
  generatedAt?: string | null
}

type SitemapEntriesResponse = {
  member: PublicSitemapEntry[]
}

function buildApiBaseUrl(): string {
  const env = getAppEnv()

  if (env.apiBaseUrl) {
    return env.apiBaseUrl
  }

  if (env.backendBaseUrl) {
    return `${env.backendBaseUrl.replace(/\/+$/, '')}/api`
  }

  return '/api'
}

export function createPublicSitemapApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getSitemapEntries(): Promise<PublicSitemapEntry[]> {
      const response = await request<SitemapEntriesResponse>('/sitemap_entries', {
        headers: {
          Accept: 'application/ld+json',
        },
      })

      return response.member
    },
  }
}
