import { useEffect, useRef, useState, type DragEvent } from 'react'
import Lightbox from 'yet-another-react-lightbox'
import 'yet-another-react-lightbox/styles.css'
import type { ImageVariant, MediaFileUploaderProps, MediaItem, UploadError } from './mediaTypes'
import {
  appendItems,
  canReorder,
  createClientId,
  isEligibleForMain,
  patchItem,
  removeItemByClientId,
  reorderItems,
  setMainItem,
  updateDescription,
} from './mediaItemHelpers'
import { processFile, revokeVariantUrls } from './mediaProcessing'
import { validateFiles } from './mediaValidation'
import { MediaUploadDropzone } from './MediaUploadDropzone'
import { MediaCard } from './MediaCard'

function pickLargestVariant(images: Record<string, ImageVariant>): ImageVariant | undefined {
  const variants = Object.values(images)
  if (variants.length === 0) {
    return undefined
  }

  return variants.reduce((largest, variant) =>
    variant.width * variant.height > largest.width * largest.height ? variant : largest,
  )
}

export function MediaFileUploader({
  value,
  onChange,
  onError,
  onRemoveRequest,
  multiple = true,
  maxFiles,
  maxFileSize,
  allowedTypes,
  imagePresets,
  dragAndDrop = true,
  sortable = true,
  showDescription = true,
  showMainSelector = true,
  showDeleteButton = true,
  disabled = false,
}: MediaFileUploaderProps) {
  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  const abortedRef = useRef<Set<string>>(new Set())

  const [bannerErrors, setBannerErrors] = useState<UploadError[]>([])
  const [galleryClientId, setGalleryClientId] = useState<string | null>(null)
  const [draggedClientId, setDraggedClientId] = useState<string | null>(null)
  const [dragOverClientId, setDragOverClientId] = useState<string | null>(null)

  function reportErrors(errors: UploadError[]) {
    if (errors.length === 0) {
      return
    }

    setBannerErrors((previous) => [...previous, ...errors])
    onError?.(errors)
  }

  async function processNewItem(item: MediaItem) {
    try {
      const images = await processFile(item.originalFile as File, imagePresets)

      if (abortedRef.current.has(item.clientId)) {
        revokeVariantUrls(images)
        return
      }

      onChange(patchItem(valueRef.current, item.clientId, { status: 'ready', images }))
    } catch (caught) {
      if (abortedRef.current.has(item.clientId)) {
        return
      }

      const message = caught instanceof Error ? caught.message : 'Failed to process image.'
      onChange(patchItem(valueRef.current, item.clientId, { status: 'error', error: message }))
      reportErrors([{ code: 'decode_failed', filename: item.filename, message }])
    }
  }

  function handleFilesSelected(files: File[]) {
    const currentValue = valueRef.current
    const { valid, errors } = validateFiles(files, {
      allowedTypes,
      maxFileSize,
      maxFiles,
      currentCount: currentValue.length,
    })

    reportErrors(errors)

    if (valid.length === 0) {
      return
    }

    const newItems: MediaItem[] = valid.map((file) => ({
      clientId: createClientId(),
      status: 'loading',
      position: 0,
      isMain: false,
      description: '',
      filename: file.name,
      images: {},
      originalFile: file,
    }))

    const { items: nextValue, overflow } = appendItems(currentValue, newItems, maxFiles)

    reportErrors(
      overflow.map((item) => ({
        code: 'max_files',
        filename: item.filename,
        message: `Maximum number of files (${maxFiles}) exceeded.`,
      })),
    )

    onChange(nextValue)

    const acceptedClientIds = new Set(nextValue.map((item) => item.clientId))
    for (const newItem of newItems) {
      if (acceptedClientIds.has(newItem.clientId)) {
        void processNewItem(newItem)
      }
    }
  }

  async function handleDelete(clientId: string) {
    const item = valueRef.current.find((candidate) => candidate.clientId === clientId)
    if (!item) {
      return
    }

    if (item.status === 'loading') {
      abortedRef.current.add(clientId)
      onChange(removeItemByClientId(valueRef.current, clientId))
      return
    }

    if (item.status === 'error' || (item.status === 'ready' && !item.id)) {
      revokeVariantUrls(item.images)
      onChange(removeItemByClientId(valueRef.current, clientId))
      return
    }

    if (!onRemoveRequest) {
      onChange(removeItemByClientId(valueRef.current, clientId))
      return
    }

    try {
      const allowed = await onRemoveRequest(item)
      if (allowed) {
        onChange(removeItemByClientId(valueRef.current, clientId))
      }
    } catch {
      // The parent is responsible for surfacing its own delete error.
    }
  }

  function handleSetMain(clientId: string) {
    onChange(setMainItem(valueRef.current, clientId))
  }

  function handleDescriptionChange(clientId: string, description: string) {
    onChange(updateDescription(valueRef.current, clientId, description))
  }

  const reorderEnabled = sortable && !disabled && canReorder(value)

  function handleDragStart(event: DragEvent<HTMLDivElement>, clientId: string) {
    if (!reorderEnabled) {
      return
    }

    event.dataTransfer.effectAllowed = 'move'
    setDraggedClientId(clientId)
  }

  function handleDragOverCard(event: DragEvent<HTMLDivElement>, clientId: string) {
    if (!reorderEnabled || !draggedClientId) {
      return
    }

    event.preventDefault()
    setDragOverClientId(clientId)
  }

  function handleDropCard(event: DragEvent<HTMLDivElement>, clientId: string) {
    event.preventDefault()

    if (!reorderEnabled || !draggedClientId) {
      return
    }

    onChange(reorderItems(valueRef.current, draggedClientId, clientId))
    setDraggedClientId(null)
    setDragOverClientId(null)
  }

  function handleDragEnd() {
    setDraggedClientId(null)
    setDragOverClientId(null)
  }

  const galleryItems = value.filter(isEligibleForMain)
  const galleryIndex = galleryClientId
    ? galleryItems.findIndex((item) => item.clientId === galleryClientId)
    : -1
  const gallerySlides = galleryItems.map((item) => {
    const variant = pickLargestVariant(item.images)
    return { src: variant?.base64 ?? variant?.path ?? '', alt: item.filename }
  })

  return (
    <div className={`admin-media-uploader ${disabled ? 'is-disabled' : ''}`}>
      {bannerErrors.length > 0 && (
        <div className="alert alert-danger admin-media-uploader__errors" role="alert">
          <div className="d-flex justify-content-between align-items-start gap-2">
            <ul className="mb-0 ps-3">
              {bannerErrors.map((error, index) => (
                <li key={`${error.filename}-${error.code}-${index}`}>
                  {error.filename}: {error.message}
                </li>
              ))}
            </ul>
            <button
              type="button"
              className="btn-close"
              aria-label="Dismiss errors"
              onClick={() => setBannerErrors([])}
            />
          </div>
        </div>
      )}

      <MediaUploadDropzone
        multiple={multiple}
        disabled={disabled}
        dragAndDrop={dragAndDrop}
        allowedTypes={allowedTypes}
        onFilesSelected={handleFilesSelected}
      />

      {value.length > 0 && (
        <div className="admin-media-uploader__grid">
          {value.map((item) => (
            <MediaCard
              key={item.clientId}
              item={item}
              disabled={disabled}
              draggable={reorderEnabled && isEligibleForMain(item)}
              isDragOver={dragOverClientId === item.clientId}
              showDescription={showDescription}
              showMainSelector={showMainSelector}
              showDeleteButton={showDeleteButton}
              onOpenGallery={setGalleryClientId}
              onSetMain={handleSetMain}
              onDescriptionChange={handleDescriptionChange}
              onDelete={(clientId) => void handleDelete(clientId)}
              onDragStart={handleDragStart}
              onDragOver={handleDragOverCard}
              onDrop={handleDropCard}
              onDragEnd={handleDragEnd}
            />
          ))}
        </div>
      )}

      <Lightbox
        open={galleryIndex !== -1}
        close={() => setGalleryClientId(null)}
        index={galleryIndex === -1 ? 0 : galleryIndex}
        slides={gallerySlides}
      />
    </div>
  )
}
