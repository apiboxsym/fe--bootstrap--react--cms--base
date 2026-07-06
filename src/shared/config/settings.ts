import settingsData from './settings.json' with { type: 'json' }

export type ImagePresetSetting = {
  key: string
  width: number
  height: number
}

export type VerticalMenuType = 'all' | 'accordion'

export type Settings = {
  siteName: string
  homeTitle: string
  homeMetaTitle: string
  homeMetaDescription: string
  logoUrl: string
  pages: string
  isPageShortUrl: boolean
  isSectionShortUrl: boolean
  verticalMenuType: VerticalMenuType
  showPageLoadingModal: boolean
  homePreviewPageLimit: number
  homePreviewSectionChildrenLimit: number
  imagePresets: Record<string, ImagePresetSetting[]>
}

const settings = settingsData as Settings

export function getSiteName(): string {
  return settings.siteName
}

export function getHomeTitle(): string {
  return settings.homeTitle
}

export function getHomeMetaTitle(): string {
  return settings.homeMetaTitle
}

export function getHomeMetaDescription(): string {
  return settings.homeMetaDescription
}

export function getLogoUrl(): string {
  return settings.logoUrl
}

export function getPagesUrlSegment(): string {
  return settings.pages
}

export function getIsPageShortUrl(): boolean {
  return settings.isPageShortUrl
}

export function getIsSectionShortUrl(): boolean {
  return settings.isSectionShortUrl
}

export function getVerticalMenuType(): VerticalMenuType {
  return settings.verticalMenuType
}

export function getShowPageLoadingModal(): boolean {
  return settings.showPageLoadingModal
}

export function getHomePreviewPageLimit(): number {
  return settings.homePreviewPageLimit
}

export function getHomePreviewSectionChildrenLimit(): number {
  return settings.homePreviewSectionChildrenLimit
}

export function getImagePresets(resource: string): ImagePresetSetting[] {
  return settings.imagePresets[resource] ?? []
}
