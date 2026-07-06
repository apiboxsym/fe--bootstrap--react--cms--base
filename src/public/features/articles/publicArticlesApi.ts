import { createHttpClient } from '../../../shared/api/httpClient'
import { getAppEnv } from '../../../shared/config/env'

export type PublicArticleRecord = {
  '@id': string
  id?: string
  title: string
  slug?: string | null
  type?: 'page' | 'section' | 'external_url' | null
  url?: string | null
  parent?: string | PublicArticleRecord | null
  position?: number | null
  showInHorizontalMenu?: boolean | null
  showInVerticalMenu?: boolean | null
  showInFooterMenu?: boolean | null
}

type ArticleCollectionResponse = {
  member: PublicArticleRecord[]
  totalItems: number
  view?: {
    next?: string
  }
}

const MAX_PAGE_HOPS = 20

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

export function createPublicArticlesApi() {
  const request = createHttpClient(buildApiBaseUrl())

  return {
    async getPublishedArticles(): Promise<PublicArticleRecord[]> {
      const articles: PublicArticleRecord[] = []
      let path: string | undefined = '/articles?publicationStatus=2&order[position]=asc'
      let hops = 0

      while (path && hops < MAX_PAGE_HOPS) {
        const response: ArticleCollectionResponse = await request(path, {
          headers: {
            Accept: 'application/ld+json',
          },
        })

        articles.push(...response.member)
        hops += 1

        // An empty page means there is nothing further, regardless of what
        // `view.next` says — the cursor pagination contract can return a
        // trailing link that no longer resolves to real data past the end.
        path = response.member.length > 0 ? response.view?.next : undefined
      }

      return articles
    },
  }
}
