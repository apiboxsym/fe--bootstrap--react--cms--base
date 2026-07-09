import type { ImagePreset, ImageVariant } from './mediaTypes'

export type InternalImageVariant = ImageVariant & { blob?: Blob }

const VARIANT_MIME_TYPE = 'image/png'

async function decodeImageBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error(`Could not decode image "${file.name}".`)
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
        return
      }

      reject(new Error('Canvas encoding failed.'))
    }, mimeType)
  })
}

async function renderSquareVariant(
  bitmap: ImageBitmap,
  preset: ImagePreset,
): Promise<InternalImageVariant> {
  const canvas = document.createElement('canvas')
  canvas.width = preset.width
  canvas.height = preset.height

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas 2D context is not available.')
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, preset.width, preset.height)

  const scale = Math.min(
    preset.width / bitmap.width,
    preset.height / bitmap.height,
  )
  const drawWidth = bitmap.width * scale
  const drawHeight = bitmap.height * scale
  const offsetX = (preset.width - drawWidth) / 2
  const offsetY = (preset.height - drawHeight) / 2

  context.drawImage(bitmap, offsetX, offsetY, drawWidth, drawHeight)

  const blob = await canvasToBlob(canvas, VARIANT_MIME_TYPE)

  return {
    width: preset.width,
    height: preset.height,
    mimeType: VARIANT_MIME_TYPE,
    path: URL.createObjectURL(blob),
    blob,
  }
}

export async function processFile(
  file: File,
  presets: ImagePreset[],
): Promise<Record<string, InternalImageVariant>> {
  const bitmap = await decodeImageBitmap(file)

  try {
    // No configured presets (e.g. backend `site_settings` doesn't define
    // this group) — skip proportional resizing entirely and keep the
    // original file/dimensions as the only variant, rather than uploading
    // nothing.
    if (presets.length === 0) {
      return {
        original: {
          width: bitmap.width,
          height: bitmap.height,
          mimeType: file.type || VARIANT_MIME_TYPE,
          path: URL.createObjectURL(file),
          blob: file,
        },
      }
    }

    const entries = await Promise.all(
      presets.map(
        async (preset) => [preset.key, await renderSquareVariant(bitmap, preset)] as const,
      ),
    )

    return Object.fromEntries(entries)
  } finally {
    bitmap.close()
  }
}

export function revokeVariantUrls(images: Record<string, ImageVariant>): void {
  for (const variant of Object.values(images)) {
    if (variant.path?.startsWith('blob:')) {
      URL.revokeObjectURL(variant.path)
    }
  }
}
