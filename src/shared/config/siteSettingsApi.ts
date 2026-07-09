import { createHttpClient } from '../api/httpClient.ts'
import { getAppEnv } from './env.ts'
import systemSiteSettingsDefaults from './systemSiteSettingsDefaults.json' with { type: 'json' }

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

export type StaticMenuPosition = 'top_menu' | 'vertical_menu' | 'footer'
export type StaticMenuLink = { title: string; url: string }
export type StaticMenuGroup = { position: StaticMenuPosition; items: StaticMenuLink[] }

export type ImagePresetSetting = { key: string; width: number; height: number }

export type I18nSiteSettings = { lang: string }

export type SiteSettingsData = {
  seo: SeoSiteSettings
  footer: FooterSiteSettings
  urls: UrlsSiteSettings
  general: GeneralSiteSettings
  menu: MenuSiteSettings
  home: HomeSiteSettings
  ui: UiSiteSettings
  pagination: PaginationSiteSettings
  imagePresets: Record<string, ImagePresetSetting[]>
  i18n: I18nSiteSettings
  /** Optional — no backend equivalent required; empty groups when absent/malformed. */
  staticMenuLinks: StaticMenuGroup[]
}

/**
 * The backend moved settings storage from `config/site_settings.yaml` to a
 * DB-backed `SiteSetting` entity/CRUD resource — the response envelope
 * changed shape accordingly: one record (`title`/`data`, `data` holding all
 * groups as nested keys) instead of one member per group (`name`/`values`).
 * See `tasks/frontend-recommendations-site-settings.md`.
 */
type SiteSettingRecord = {
  id?: string
  title: string
  /** Can be entirely absent on a freshly-created record with no data ever saved — not just individual groups missing inside it. */
  data?: Record<string, unknown>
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
  'imagePresets',
  'i18n',
] as const

export type SystemGroupName = (typeof GROUP_NAMES)[number]

/**
 * The raw, backend-facing default values for every required `site_settings`
 * group — used both as the fallback when a group is entirely absent from a
 * live response (see `resolveGroupValues` below) and as the payload an admin
 * writes back when repairing a record via `SystemSettingsRepairPrompt`
 * (`src/admin/components/SystemSettingsRepairPrompt.tsx`). Kept in its own
 * JSON file rather than inline so both read (fallback) and write (repair)
 * sides always agree on the same values.
 */
const SYSTEM_SITE_SETTINGS_DEFAULTS = systemSiteSettingsDefaults as Record<
  SystemGroupName,
  Record<string, unknown>
>

export function getSystemSiteSettingsDefault(name: SystemGroupName): Record<string, unknown> {
  return SYSTEM_SITE_SETTINGS_DEFAULTS[name]
}

/** Builds the `data` patch for a repair write — one entry per missing group, taken verbatim from the system defaults. */
export function buildSystemSiteSettingsRepairPayload(
  missingGroups: SystemGroupName[],
): Record<string, unknown> {
  return Object.fromEntries(missingGroups.map((name) => [name, SYSTEM_SITE_SETTINGS_DEFAULTS[name]]))
}

/**
 * Merges a repair write's missing-group defaults into whatever `data` the
 * backend record currently holds. Required because `data` is a single
 * opaque JSON column, not a nested API Platform resource graph — a
 * `application/merge-patch+json` request replaces the *whole* `data` value
 * with whatever this call sends for it instead of deep-merging its keys.
 * Sending only the missing groups as the entire `data` patch silently wiped
 * every other group already stored on a real backend record (confirmed
 * live) — always PATCH the full merged object instead, never a partial one.
 */
export function mergeSiteSettingsRepairData(
  currentData: unknown,
  missingGroupsDefaults: Record<string, unknown>,
): Record<string, unknown> {
  const current =
    currentData && typeof currentData === 'object' && !Array.isArray(currentData)
      ? (currentData as Record<string, unknown>)
      : {}

  return { ...current, ...missingGroupsDefaults }
}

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

/**
 * Resolves one required group's raw values. Unlike a genuinely malformed
 * field *inside* a present group (still a hard `SiteSettingsParseError` via
 * `requireString`/etc. below), a group that's entirely absent — or the
 * whole "site" record itself missing — degrades to the system default
 * instead of blocking the app, and is recorded in `missingGroups` so the
 * admin app can offer to write it back (`SystemSettingsRepairPrompt.tsx`).
 */
function resolveGroupValues(
  record: SiteSettingRecord | undefined,
  name: SystemGroupName,
  missingGroups: SystemGroupName[],
): Record<string, unknown> {
  const group = record?.data?.[name]
  if (typeof group === 'object' && group !== null && !Array.isArray(group)) {
    return group as Record<string, unknown>
  }

  missingGroups.push(name)
  return SYSTEM_SITE_SETTINGS_DEFAULTS[name]
}

/**
 * `staticMenuLinks` has no backend equivalent required yet — unlike every
 * other group, a missing or malformed value here degrades to an empty
 * default (no static links) instead of blocking the whole app on
 * `SiteSettingsParseError`, and it isn't tracked in `missingGroups`/offered
 * for repair.
 */
function parseStaticMenuLinks(raw: unknown): StaticMenuGroup[] {
  if (!Array.isArray(raw)) {
    return []
  }

  const groups: StaticMenuGroup[] = []

  for (const entry of raw) {
    if (typeof entry !== 'object' || entry === null) {
      continue
    }

    const { position, items } = entry as Record<string, unknown>
    if (position !== 'top_menu' && position !== 'vertical_menu' && position !== 'footer') {
      continue
    }
    if (!Array.isArray(items)) {
      continue
    }

    const parsedItems: StaticMenuLink[] = []
    for (const item of items) {
      if (typeof item !== 'object' || item === null) {
        continue
      }

      const { title, url } = item as Record<string, unknown>
      if (typeof title === 'string' && typeof url === 'string') {
        parsedItems.push({ title, url })
      }
    }

    groups.push({ position, items: parsedItems })
  }

  return groups
}

/**
 * Defensive per-entry parsing of an already-resolved `imagePresets` group
 * (real backend data or the system default from `resolveGroupValues`) — an
 * individual malformed preset/resource is dropped rather than failing the
 * whole group, same leniency as the other groups' individual field checks.
 */
function parseImagePresets(raw: unknown): Record<string, ImagePresetSetting[]> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {}
  }

  const result: Record<string, ImagePresetSetting[]> = {}

  for (const [resource, presets] of Object.entries(raw as Record<string, unknown>)) {
    if (!Array.isArray(presets)) {
      continue
    }

    const parsedPresets: ImagePresetSetting[] = []
    for (const preset of presets) {
      if (typeof preset !== 'object' || preset === null) {
        continue
      }

      const { key, width, height } = preset as Record<string, unknown>
      const numericWidth = Number(width)
      const numericHeight = Number(height)
      if (typeof key === 'string' && Number.isFinite(numericWidth) && Number.isFinite(numericHeight)) {
        parsedPresets.push({ key, width: numericWidth, height: numericHeight })
      }
    }

    result[resource] = parsedPresets
  }

  return result
}

export type SiteSettingsFetchResult = {
  data: SiteSettingsData
  /** Required groups that were entirely absent from the response (or there was no "site" record at all) — resolved to system defaults instead of blocking. */
  missingGroups: SystemGroupName[]
  /** The "site" record's own `id`, if one exists — `undefined` means no record exists yet at all (a repair write must `POST` a new one instead of `PATCH`). */
  recordId?: string
}

export async function fetchSiteSettings(): Promise<SiteSettingsFetchResult> {
  const request = createHttpClient(buildApiBaseUrl())

  const response = await request<SiteSettingCollectionResponse>(buildSiteSettingsPath(), {
    headers: {
      Accept: 'application/ld+json',
    },
  })

  const record = response.member.find((candidate) => candidate.title === SITE_SETTINGS_TITLE)
  const missingGroups: SystemGroupName[] = []

  const seoValues = resolveGroupValues(record, 'seo', missingGroups)
  const footerValues = resolveGroupValues(record, 'footer', missingGroups)
  const urlsValues = resolveGroupValues(record, 'urls', missingGroups)
  const generalValues = resolveGroupValues(record, 'general', missingGroups)
  const menuValues = resolveGroupValues(record, 'menu', missingGroups)
  const uiValues = resolveGroupValues(record, 'ui', missingGroups)
  const homeValues = resolveGroupValues(record, 'home', missingGroups)
  const paginationValues = resolveGroupValues(record, 'pagination', missingGroups)
  const imagePresetsValues = resolveGroupValues(record, 'imagePresets', missingGroups)
  const i18nValues = resolveGroupValues(record, 'i18n', missingGroups)

  return {
    data: {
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
        homePreviewSectionChildrenLimit: requireNumber(
          homeValues,
          'homePreviewSectionChildrenLimit',
        ),
      },
      pagination: {
        articlesItemsPerPage: requireNumber(paginationValues, 'articlesItemsPerPage'),
        articleImagesItemsPerPage: requireNumber(paginationValues, 'articleImagesItemsPerPage'),
        useArticleImagesCursorPagination: requireBoolean(
          paginationValues,
          'useArticleImagesCursorPagination',
        ),
      },
      imagePresets: parseImagePresets(imagePresetsValues),
      i18n: {
        lang: requireString(i18nValues, 'lang'),
      },
      staticMenuLinks: parseStaticMenuLinks(record?.data?.staticMenuLinks),
    },
    missingGroups,
    recordId: record?.id,
  }
}
