import type { ImageVariant, MediaItem } from './mediaTypes'
import type { InternalImageVariant } from './mediaProcessing'

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read blob.'))
    reader.readAsDataURL(blob)
  })
}

async function exportVariant(
  variant: InternalImageVariant,
): Promise<ImageVariant> {
  if (!variant.blob) {
    return {
      width: variant.width,
      height: variant.height,
      mimeType: variant.mimeType,
      path: variant.path,
    }
  }

  return {
    width: variant.width,
    height: variant.height,
    mimeType: variant.mimeType,
    base64: await blobToDataUrl(variant.blob),
  }
}

export async function exportMediaItemsWithBase64(
  items: MediaItem[],
): Promise<MediaItem[]> {
  return Promise.all(
    items.map(async (item) => {
      const images = item.images as Record<string, InternalImageVariant>
      const entries = await Promise.all(
        Object.entries(images).map(
          async ([key, variant]) => [key, await exportVariant(variant)] as const,
        ),
      )

      const { originalFile: _originalFile, ...rest } = item

      return {
        ...rest,
        images: Object.fromEntries(entries),
      }
    }),
  )
}
