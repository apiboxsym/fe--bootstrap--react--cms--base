import settingsData from './settings.json' with { type: 'json' }

export type ImagePresetSetting = {
  key: string
  width: number
  height: number
}

export type VerticalMenuType = 'all' | 'accordion'

export type StaticMenuPosition = 'top_menu' | 'vertical_menu' | 'footer'

export type StaticMenuLink = {
  title: string
  url: string
}

export type StaticMenuGroup = {
  position: StaticMenuPosition
  items: StaticMenuLink[]
}

export type Settings = {
  siteName: string
  homeTitle: string
  homeMetaTitle: string
  homeMetaDescription: string
  logoUrl: string
  isPageShortUrl: boolean
  isSectionShortUrl: boolean
  verticalMenuType: VerticalMenuType
  showPageLoadingModal: boolean
  showPagePreview: boolean
  articlesItemsPerPage: number
  articleImagesItemsPerPage: number
  useArticleImagesCursorPagination: boolean
  homePreviewPageLimit: number
  homePreviewSectionChildrenLimit: number
  imagePresets: Record<string, ImagePresetSetting[]>
  staticMenuLinks: StaticMenuGroup[]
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

export function getShowPagePreview(): boolean {
  return settings.showPagePreview
}

export function getArticlesItemsPerPage(): number {
  return settings.articlesItemsPerPage
}

export function getArticleImagesItemsPerPage(): number {
  return settings.articleImagesItemsPerPage
}

export function getUseArticleImagesCursorPagination(): boolean {
  return settings.useArticleImagesCursorPagination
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

export function getStaticMenuLinks(position: StaticMenuPosition): StaticMenuLink[] {
  return settings.staticMenuLinks.find((group) => group.position === position)?.items ?? []
}
