import {
  fetchSiteSettings,
  type ImagePresetSetting,
  type SiteSettingsData,
  type StaticMenuPosition,
  type SystemGroupName,
} from './siteSettingsApi.ts'

export type SiteSettingsStatus = 'idle' | 'loading' | 'ready' | 'error'

const defaultSiteSettings: SiteSettingsData = {
  seo: { metaTitle: '', metaDescription: '' },
  footer: { copyright: undefined, showSocialLinks: false },
  urls: { isPageShortUrl: false, isSectionShortUrl: false },
  general: { siteName: '', homeTitle: '', logoUrl: '' },
  menu: { verticalMenuType: 'all' },
  ui: { showPageLoadingModal: false, showPagePreview: false },
  home: { homePreviewPageLimit: 5, homePreviewSectionChildrenLimit: 6 },
  pagination: {
    articlesItemsPerPage: 10,
    articleImagesItemsPerPage: 10,
    useArticleImagesCursorPagination: false,
  },
  staticMenuLinks: [],
  imagePresets: {},
  i18n: { lang: 'en' },
}

/**
 * The live settings cache. Holds placeholder defaults until `loadSiteSettings()`
 * resolves and overwrites every field from the backend response — components
 * should gate rendering on `getSiteSettingsStatus() === 'ready'` (see
 * `PublicApp.tsx`/`AdminApp.tsx`) rather than relying on these defaults.
 * Tests may mutate this object's nested properties directly to exercise
 * specific values without a network call.
 */
export const siteSettingsCache: SiteSettingsData = structuredClone(defaultSiteSettings)

let status: SiteSettingsStatus = 'idle'
let loadPromise: Promise<void> | null = null

/**
 * Required groups missing from the live response (or no "site" record at
 * all) — `siteSettingsCache` already holds system defaults for these, this
 * just lets the admin app know it should offer to write them back. See
 * `src/admin/components/SystemSettingsRepairPrompt.tsx`.
 */
let missingSystemGroups: SystemGroupName[] = []
let siteSettingsRecordId: string | undefined

/** Fetches once; safe to call multiple times — later calls reuse the same in-flight/settled promise. */
export function loadSiteSettings(): Promise<void> {
  if (loadPromise) {
    return loadPromise
  }

  status = 'loading'
  loadPromise = fetchSiteSettings()
    .then(({ data, missingGroups, recordId }) => {
      Object.assign(siteSettingsCache, data)
      missingSystemGroups = missingGroups
      siteSettingsRecordId = recordId
      status = 'ready'
    })
    .catch((error: unknown) => {
      status = 'error'
      throw error
    })

  return loadPromise
}

export function getSiteSettingsStatus(): SiteSettingsStatus {
  return status
}

export function getMissingSystemGroups(): SystemGroupName[] {
  return missingSystemGroups
}

export function getSiteSettingsRecordId(): string | undefined {
  return siteSettingsRecordId
}

/**
 * The repair write always sends the exact same system default values
 * already cached as fallbacks (see `resolveGroupValues` in
 * `siteSettingsApi.ts`), so a successful write needs no re-fetch — just
 * clear the missing-groups list and record the new/confirmed record id.
 */
export function markSystemGroupsRepaired(recordId: string): void {
  missingSystemGroups = []
  siteSettingsRecordId = recordId
}

// seo
export function getHomeMetaTitle(): string {
  return siteSettingsCache.seo.metaTitle
}

export function getHomeMetaDescription(): string {
  return siteSettingsCache.seo.metaDescription
}

// footer
export function getFooterCopyright(): string | undefined {
  return siteSettingsCache.footer.copyright
}

export function getShowFooterSocialLinks(): boolean {
  return siteSettingsCache.footer.showSocialLinks ?? false
}

// urls
export function getIsPageShortUrl(): boolean {
  return siteSettingsCache.urls.isPageShortUrl
}

export function getIsSectionShortUrl(): boolean {
  return siteSettingsCache.urls.isSectionShortUrl
}

// general
export function getSiteName(): string {
  return siteSettingsCache.general.siteName
}

export function getHomeTitle(): string {
  return siteSettingsCache.general.homeTitle
}

export function getLogoUrl(): string {
  return siteSettingsCache.general.logoUrl
}

// menu
export function getVerticalMenuType(): 'all' | 'accordion' {
  return siteSettingsCache.menu.verticalMenuType
}

// ui
export function getShowPageLoadingModal(): boolean {
  return siteSettingsCache.ui.showPageLoadingModal
}

export function getShowPagePreview(): boolean {
  return siteSettingsCache.ui.showPagePreview
}

// home
export function getHomePreviewPageLimit(): number {
  return siteSettingsCache.home.homePreviewPageLimit
}

export function getHomePreviewSectionChildrenLimit(): number {
  return siteSettingsCache.home.homePreviewSectionChildrenLimit
}

// pagination
export function getArticlesItemsPerPage(): number {
  return siteSettingsCache.pagination.articlesItemsPerPage
}

export function getArticleImagesItemsPerPage(): number {
  return siteSettingsCache.pagination.articleImagesItemsPerPage
}

export function getUseArticleImagesCursorPagination(): boolean {
  return siteSettingsCache.pagination.useArticleImagesCursorPagination
}

// staticMenuLinks
export function getStaticMenuLinks(position: StaticMenuPosition) {
  return siteSettingsCache.staticMenuLinks.find((group) => group.position === position)?.items ?? []
}

// imagePresets
export function getImagePresets(resource: string): ImagePresetSetting[] {
  return siteSettingsCache.imagePresets[resource] ?? []
}

// i18n
export function getLang(): string {
  return siteSettingsCache.i18n.lang
}
