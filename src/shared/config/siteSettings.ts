import { fetchSiteSettings, type SiteSettingsData } from './siteSettingsApi.ts'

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

/** Fetches once; safe to call multiple times — later calls reuse the same in-flight/settled promise. */
export function loadSiteSettings(): Promise<void> {
  if (loadPromise) {
    return loadPromise
  }

  status = 'loading'
  loadPromise = fetchSiteSettings()
    .then((data) => {
      Object.assign(siteSettingsCache, data)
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
