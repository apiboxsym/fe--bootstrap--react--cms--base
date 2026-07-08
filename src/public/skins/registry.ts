import type { ComponentType } from 'react'
import { skin as sectionDefault } from './section/default'
import { skin as pageDefault } from './page/default'
import { skin as externalUrlDefault } from './external_url/default'
import { skin as sectionNews } from './section/news'
import { skin as pageNews } from './page/news'
import { skin as externalUrlNews } from './external_url/news'
import type {
  ArticleCardSkinProps,
  ArticleDetailSkinProps,
  ArticleSkinMeta,
  ArticleSkinModule,
  ArticleSkinType,
} from './types'

export * from './types'

const DEFAULT_SKIN_KEY = 'default'

const catalogs: Record<ArticleSkinType, Record<string, ArticleSkinModule>> = {
  section: { [DEFAULT_SKIN_KEY]: sectionDefault, news: sectionNews },
  page: { [DEFAULT_SKIN_KEY]: pageDefault, news: pageNews },
  external_url: { [DEFAULT_SKIN_KEY]: externalUrlDefault, news: externalUrlNews },
}

/** `PublicArticleRecord.type` is optional/nullable in the API type — articles always carry a real type in practice, `page` is the safe structural fallback. */
export function resolveArticleSkinType(type?: string | null): ArticleSkinType {
  return type === 'section' || type === 'external_url' ? type : 'page'
}

export function listSkins(type: ArticleSkinType): ArticleSkinMeta[] {
  return Object.values(catalogs[type]).map((entry) => entry.meta)
}

function resolveSkinModule(type: ArticleSkinType, name?: string | null): ArticleSkinModule {
  const catalog = catalogs[type]
  const key = name && catalog[name] ? name : DEFAULT_SKIN_KEY
  return catalog[key]
}

/** `null` for `external_url` (and for any skin that genuinely has no detail view). */
export function resolveDetailView(
  type: ArticleSkinType,
  name?: string | null,
): ComponentType<ArticleDetailSkinProps> | null {
  return resolveSkinModule(type, name).DetailView ?? null
}

export function resolveCardView(
  type: ArticleSkinType,
  name?: string | null,
): ComponentType<ArticleCardSkinProps> {
  return resolveSkinModule(type, name).CardView
}
