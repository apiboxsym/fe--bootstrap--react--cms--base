export type ImageVariant = {
  width: number
  height: number
  mimeType: string
  path?: string
  base64?: string
}

export type MediaItemStatus = 'loading' | 'ready' | 'existing' | 'error'

export type MediaItem = {
  id?: string
  clientId: string
  status: MediaItemStatus
  position: number
  isMain: boolean
  description: string
  filename: string
  error?: string
  images: Record<string, ImageVariant>
  originalFile?: File
}

export type ImagePreset = {
  key: string
  width: number
  height: number
}

export type UploadErrorCode =
  | 'unsupported_type'
  | 'too_large'
  | 'decode_failed'
  | 'max_files'

export type UploadError = {
  code: UploadErrorCode
  filename: string
  message: string
}

export type MediaFileUploaderProps = {
  value: MediaItem[]
  onChange: (items: MediaItem[]) => void
  onError?: (errors: UploadError[]) => void
  onRemoveRequest?: (item: MediaItem) => Promise<boolean> | boolean

  multiple?: boolean
  maxFiles?: number
  maxFileSize?: number
  allowedTypes?: string[]
  imagePresets: ImagePreset[]

  dragAndDrop?: boolean
  sortable?: boolean
  showDescription?: boolean
  showMainSelector?: boolean
  showDeleteButton?: boolean
  disabled?: boolean
}
