import { createHttpClient } from '../api/httpClient.ts'
import { getAppEnv } from './env.ts'

export type SeoSiteSettings = { metaTitle: string; metaDescription: string }
export type FooterSiteSettings = { copyright?: string; showSocialLinks?: boolean }
export type UrlsSiteSettings = { isPageShortUrl: boolean; isSectionShortUrl: boolean }
export type GeneralSiteSettings = { siteName: string; homeTitle: string; logoUrl: string }
export type MenuSiteSettings = { verticalMenuType: 'all' | 'accordion' }
export type UiSiteSettings = { showPageLoadingModal: boolean; showPagePreview: boolean }
export type HomeSiteSettings = {
  homePreviewPageLimit: number
  homePreviewSectionChildrenLimit: number
}
export type PaginationSiteSettings = {
  articlesItemsPerPage: number
  articleImagesItemsPerPage: number
  useArticleImagesCursorPagination: boolean
}

export type SiteSettingsData = {
  seo: SeoSiteSettings
  footer: FooterSiteSettings
  urls: UrlsSiteSettings
  general: GeneralSiteSettings
  menu: MenuSiteSettings
  home: HomeSiteSettings
  ui: UiSiteSettings
  pagination: PaginationSiteSettings
}

/**
 * The backend moved settings storage from `config/site_settings.yaml` to a
 * DB-backed `SiteSetting` entity/CRUD resource — the response envelope
 * changed shape accordingly: one record (`title`/`data`, `data` holding all
 * groups as nested keys) instead of one member per group (`name`/`values`).
 * See `tasks/frontend-recommendations-site-settings.md`.
 */
type SiteSettingRecord = {
  title: string
  data: Record<string, unknown>
}

type SiteSettingCollectionResponse = {
  member: SiteSettingRecord[]
}

const GROUP_NAMES = [
  'seo',
  'footer',
  'urls',
  'general',
  'menu',
  'ui',
  'home',
  'pagination',
] as const

/** The one settings record the whole app reads from — see the module doc comment above. */
const SITE_SETTINGS_TITLE = 'site'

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

function buildSiteSettingsPath(): string {
  return `/site_settings?title=${encodeURIComponent(SITE_SETTINGS_TITLE)}`
}

class SiteSettingsParseError extends Error {}

function requireString(values: Record<string, unknown>, key: string): string {
  const value = values[key]
  if (typeof value !== 'string') {
    throw new SiteSettingsParseError(`Expected string field "${key}", got ${typeof value}`)
  }

  return value
}

function optionalString(values: Record<string, unknown>, key: string): string | undefined {
  const value = values[key]
  return typeof value === 'string' ? value : undefined
}

function requireBoolean(values: Record<string, unknown>, key: string): boolean {
  const value = values[key]
  if (typeof value !== 'boolean') {
    throw new SiteSettingsParseError(`Expected boolean field "${key}", got ${typeof value}`)
  }

  return value
}

function optionalBoolean(values: Record<string, unknown>, key: string): boolean | undefined {
  const value = values[key]
  return typeof value === 'boolean' ? value : undefined
}

function requireNumber(values: Record<string, unknown>, key: string): number {
  const value = Number(values[key])
  if (!Number.isFinite(value)) {
    throw new SiteSettingsParseError(`Expected numeric field "${key}", got ${String(values[key])}`)
  }

  return value
}

/**
 * The backend currently sends `"tree"` for the full nested-tree mode; the
 * frontend's own name for that mode is `"all"`. Normalized here so the rest
 * of the app only ever sees the two values it already knows about — see
 * `tasks/backend-recommendations-site-settings.md` for the rename ask.
 */
function parseVerticalMenuType(values: Record<string, unknown>): 'all' | 'accordion' {
  const raw = values.verticalMenuType

  if (raw === 'tree' || raw === 'all') {
    return 'all'
  }

  if (raw === 'accordion') {
    return 'accordion'
  }

  throw new SiteSettingsParseError(`Unrecognized menu.verticalMenuType value: ${String(raw)}`)
}

function findGroupValues(
  record: SiteSettingRecord | undefined,
  name: (typeof GROUP_NAMES)[number],
): Record<string, unknown> {
  if (!record) {
    throw new SiteSettingsParseError(`Missing "${SITE_SETTINGS_TITLE}" site_settings record`)
  }

  const group = record.data[name]
  if (typeof group !== 'object' || group === null || Array.isArray(group)) {
    throw new SiteSettingsParseError(`Missing "${name}" group in site_settings record's "data"`)
  }

  return group as Record<string, unknown>
}

export async function fetchSiteSettings(): Promise<SiteSettingsData> {
  const request = createHttpClient(buildApiBaseUrl())

  const response = await request<SiteSettingCollectionResponse>(buildSiteSettingsPath(), {
    headers: {
      Accept: 'application/ld+json',
    },
  })

  const record = response.member.find((candidate) => candidate.title === SITE_SETTINGS_TITLE)

  const seoValues = findGroupValues(record, 'seo')
  const footerValues = findGroupValues(record, 'footer')
  const urlsValues = findGroupValues(record, 'urls')
  const generalValues = findGroupValues(record, 'general')
  const menuValues = findGroupValues(record, 'menu')
  const uiValues = findGroupValues(record, 'ui')
  const homeValues = findGroupValues(record, 'home')
  const paginationValues = findGroupValues(record, 'pagination')

  return {
    seo: {
      metaTitle: requireString(seoValues, 'metaTitle'),
      metaDescription: requireString(seoValues, 'metaDescription'),
    },
    footer: {
      copyright: optionalString(footerValues, 'copyright'),
      showSocialLinks: optionalBoolean(footerValues, 'showSocialLinks'),
    },
    urls: {
      isPageShortUrl: requireBoolean(urlsValues, 'isPageShortUrl'),
      isSectionShortUrl: requireBoolean(urlsValues, 'isSectionShortUrl'),
    },
    general: {
      siteName: requireString(generalValues, 'siteName'),
      homeTitle: requireString(generalValues, 'homeTitle'),
      logoUrl: optionalString(generalValues, 'logoUrl') ?? '',
    },
    menu: {
      verticalMenuType: parseVerticalMenuType(menuValues),
    },
    ui: {
      showPageLoadingModal: requireBoolean(uiValues, 'showPageLoadingModal'),
      showPagePreview: requireBoolean(uiValues, 'showPagePreview'),
    },
    home: {
      homePreviewPageLimit: requireNumber(homeValues, 'homePreviewPageLimit'),
      homePreviewSectionChildrenLimit: requireNumber(homeValues, 'homePreviewSectionChildrenLimit'),
    },
    pagination: {
      articlesItemsPerPage: requireNumber(paginationValues, 'articlesItemsPerPage'),
      articleImagesItemsPerPage: requireNumber(paginationValues, 'articleImagesItemsPerPage'),
      useArticleImagesCursorPagination: requireBoolean(
        paginationValues,
        'useArticleImagesCursorPagination',
      ),
    },
  }
}
