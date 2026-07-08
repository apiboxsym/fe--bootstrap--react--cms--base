import settingsData from './settings.json' with { type: 'json' }

export type ImagePresetSetting = {
  key: string
  width: number
  height: number
}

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
  imagePresets: Record<string, ImagePresetSetting[]>
  staticMenuLinks: StaticMenuGroup[]
}

const settings = settingsData as Settings

export function getImagePresets(resource: string): ImagePresetSetting[] {
  return settings.imagePresets[resource] ?? []
}

export function getStaticMenuLinks(position: StaticMenuPosition): StaticMenuLink[] {
  return settings.staticMenuLinks.find((group) => group.position === position)?.items ?? []
}
