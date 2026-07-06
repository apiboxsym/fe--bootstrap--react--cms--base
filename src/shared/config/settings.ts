import settingsData from './settings.json'

export type ImagePresetSetting = {
  key: string
  width: number
  height: number
}

export type Settings = {
  siteName: string
  homeTitle: string
  logoUrl: string
  imagePresets: Record<string, ImagePresetSetting[]>
}

const settings = settingsData as Settings

export function getSiteName(): string {
  return settings.siteName
}

export function getHomeTitle(): string {
  return settings.homeTitle
}

export function getLogoUrl(): string {
  return settings.logoUrl
}

export function getImagePresets(resource: string): ImagePresetSetting[] {
  return settings.imagePresets[resource] ?? []
}
