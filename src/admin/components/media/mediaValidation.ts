import type { UploadError } from './mediaTypes'

export const DEFAULT_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const DEFAULT_MAX_FILE_SIZE = 10 * 1024 * 1024

export type ValidateFilesOptions = {
  allowedTypes?: string[]
  maxFileSize?: number
  maxFiles?: number
  currentCount: number
}

export type ValidateFilesResult = {
  valid: File[]
  errors: UploadError[]
}

export function validateFiles(
  files: File[],
  options: ValidateFilesOptions,
): ValidateFilesResult {
  const allowedTypes = options.allowedTypes ?? DEFAULT_ALLOWED_TYPES
  const maxFileSize = options.maxFileSize ?? DEFAULT_MAX_FILE_SIZE
  const remainingSlots =
    options.maxFiles === undefined
      ? Number.POSITIVE_INFINITY
      : Math.max(0, options.maxFiles - options.currentCount)

  const valid: File[] = []
  const errors: UploadError[] = []

  for (const file of files) {
    if (valid.length >= remainingSlots) {
      errors.push({
        code: 'max_files',
        filename: file.name,
        message: `Maximum number of files (${options.maxFiles}) exceeded.`,
      })
      continue
    }

    if (!allowedTypes.includes(file.type)) {
      errors.push({
        code: 'unsupported_type',
        filename: file.name,
        message: `File type "${file.type || 'unknown'}" is not supported.`,
      })
      continue
    }

    if (file.size > maxFileSize) {
      errors.push({
        code: 'too_large',
        filename: file.name,
        message: `File exceeds the maximum size of ${Math.round(maxFileSize / (1024 * 1024))}MB.`,
      })
      continue
    }

    valid.push(file)
  }

  return { valid, errors }
}
