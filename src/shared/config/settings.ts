import settingsData from './settings.json'

export type ImagePresetSetting = {
  key: string
  width: number
  height: number
}

export type Settings = {
  imagePresets: Record<string, ImagePresetSetting[]>
}

const settings = settingsData as Settings

export function getImagePresets(resource: string): ImagePresetSetting[] {
  return settings.imagePresets[resource] ?? []
}
