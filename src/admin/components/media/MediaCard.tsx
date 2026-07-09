import type { DragEvent } from 'react'
import { Star, StarFill, Trash } from 'react-bootstrap-icons'
import type { ImageVariant, MediaItem } from './mediaTypes'
import { IconButton } from '../IconButton'

type MediaCardProps = {
  item: MediaItem
  disabled?: boolean
  draggable: boolean
  isDragOver: boolean
  showDescription?: boolean
  showMainSelector?: boolean
  showDeleteButton?: boolean
  onOpenGallery: (clientId: string) => void
  onSetMain: (clientId: string) => void
  onDescriptionChange: (clientId: string, value: string) => void
  onDelete: (clientId: string) => void
  onDragStart: (event: DragEvent<HTMLDivElement>, clientId: string) => void
  onDragOver: (event: DragEvent<HTMLDivElement>, clientId: string) => void
  onDrop: (event: DragEvent<HTMLDivElement>, clientId: string) => void
  onDragEnd: () => void
}

function pickPreviewVariant(images: Record<string, ImageVariant>): ImageVariant | undefined {
  const variants = Object.values(images)
  if (variants.length === 0) {
    return undefined
  }

  return variants.reduce((smallest, variant) =>
    variant.width * variant.height < smallest.width * smallest.height ? variant : smallest,
  )
}

export function MediaCard({
  item,
  disabled = false,
  draggable,
  isDragOver,
  showDescription = true,
  showMainSelector = true,
  showDeleteButton = true,
  onOpenGallery,
  onSetMain,
  onDescriptionChange,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: MediaCardProps) {
  const cardClassName = [
    'admin-media-card',
    `is-${item.status}`,
    isDragOver ? 'is-drag-over' : '',
  ]
    .filter(Boolean)
    .join(' ')

  if (item.status === 'loading') {
    return (
      <div className={cardClassName}>
        <div className="admin-media-card__preview placeholder-glow">
          <span className="placeholder admin-media-card__placeholder" />
        </div>
        <div className="progress admin-media-card__progress" role="progressbar" aria-label="Processing image">
          <div className="progress-bar progress-bar-striped progress-bar-animated" style={{ width: '100%' }} />
        </div>
        {showDeleteButton && (
          <IconButton
            icon={Trash}
            label="Delete"
            className="btn btn-sm btn-outline-danger w-100 mt-2"
            onClick={() => onDelete(item.clientId)}
          />
        )}
      </div>
    )
  }

  if (item.status === 'error') {
    return (
      <div className={cardClassName}>
        <div className="admin-media-card__preview admin-media-card__preview--error">
          <span className="text-danger small px-2 text-center">{item.error ?? 'Invalid image'}</span>
        </div>
        {showDeleteButton && (
          <IconButton
            icon={Trash}
            label="Delete"
            className="btn btn-sm btn-outline-danger w-100 mt-2"
            onClick={() => onDelete(item.clientId)}
          />
        )}
      </div>
    )
  }

  const previewVariant = pickPreviewVariant(item.images)
  const previewSrc = previewVariant?.base64 ?? previewVariant?.path

  return (
    <div
      className={cardClassName}
      draggable={draggable}
      onDragStart={(event) => onDragStart(event, item.clientId)}
      onDragOver={(event) => onDragOver(event, item.clientId)}
      onDrop={(event) => onDrop(event, item.clientId)}
      onDragEnd={onDragEnd}
    >
      <button
        type="button"
        className="admin-media-card__preview-button"
        onClick={() => onOpenGallery(item.clientId)}
      >
        {previewSrc ? (
          <img src={previewSrc} alt={item.filename} className="admin-media-card__image" />
        ) : (
          <span className="admin-media-card__preview admin-media-card__preview--empty" />
        )}
      </button>

      {showMainSelector && (
        <IconButton
          icon={item.isMain ? StarFill : Star}
          label={item.isMain ? 'Main image' : 'Set as main'}
          className={`btn btn-sm w-100 mt-2 ${item.isMain ? 'btn-warning' : 'btn-outline-secondary'}`}
          onClick={() => onSetMain(item.clientId)}
          disabled={disabled}
        />
      )}

      {showDescription && (
        <input
          type="text"
          className="form-control form-control-sm mt-2"
          placeholder="Description"
          value={item.description}
          onChange={(event) => onDescriptionChange(item.clientId, event.target.value)}
          disabled={disabled}
        />
      )}

      {showDeleteButton && (
        <IconButton
          icon={Trash}
          label="Delete"
          className="btn btn-sm btn-outline-danger w-100 mt-2"
          onClick={() => onDelete(item.clientId)}
          disabled={disabled}
        />
      )}
    </div>
  )
}
