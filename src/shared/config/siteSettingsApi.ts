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

type SiteSettingMember = {
  name: string
  values: Record<string, unknown>
}

type SiteSettingCollectionResponse = {
  member: SiteSettingMember[]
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
  const params = new URLSearchParams()
  for (const name of GROUP_NAMES) {
    params.append('names[]', name)
  }

  return `/site_settings?${params.toString()}`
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
  members: SiteSettingMember[],
  name: (typeof GROUP_NAMES)[number],
): Record<string, unknown> {
  const member = members.find((candidate) => candidate.name === name)
  if (!member) {
    throw new SiteSettingsParseError(`Missing "${name}" group in site_settings response`)
  }

  return member.values
}

export async function fetchSiteSettings(): Promise<SiteSettingsData> {
  const request = createHttpClient(buildApiBaseUrl())

  const response = await request<SiteSettingCollectionResponse>(buildSiteSettingsPath(), {
    headers: {
      Accept: 'application/ld+json',
    },
  })

  const seoValues = findGroupValues(response.member, 'seo')
  const footerValues = findGroupValues(response.member, 'footer')
  const urlsValues = findGroupValues(response.member, 'urls')
  const generalValues = findGroupValues(response.member, 'general')
  const menuValues = findGroupValues(response.member, 'menu')
  const uiValues = findGroupValues(response.member, 'ui')
  const homeValues = findGroupValues(response.member, 'home')
  const paginationValues = findGroupValues(response.member, 'pagination')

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
