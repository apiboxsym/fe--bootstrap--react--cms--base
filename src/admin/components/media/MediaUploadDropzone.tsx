import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'

type MediaUploadDropzoneProps = {
  multiple?: boolean
  disabled?: boolean
  dragAndDrop?: boolean
  allowedTypes?: string[]
  onFilesSelected: (files: File[]) => void
}

export function MediaUploadDropzone({
  multiple = true,
  disabled = false,
  dragAndDrop = true,
  allowedTypes,
  onFilesSelected,
}: MediaUploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isDragActive, setIsDragActive] = useState(false)

  function openFileDialog() {
    if (!disabled) {
      inputRef.current?.click()
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''

    if (files.length > 0) {
      onFilesSelected(files)
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    if (!dragAndDrop || disabled) {
      return
    }

    event.preventDefault()
    setIsDragActive(true)
  }

  function handleDragLeave() {
    setIsDragActive(false)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    if (!dragAndDrop || disabled) {
      return
    }

    event.preventDefault()
    setIsDragActive(false)

    const files = Array.from(event.dataTransfer.files ?? [])
    if (files.length > 0) {
      onFilesSelected(files)
    }
  }

  return (
    <div
      className={`admin-media-uploader__dropzone ${isDragActive ? 'is-active' : ''} ${disabled ? 'is-disabled' : ''}`}
      onClick={openFileDialog}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-disabled={disabled}
    >
      <p className="mb-1 fw-semibold">
        {dragAndDrop ? 'Drag images here or click to select files' : 'Click to select files'}
      </p>
      <p className="text-secondary small mb-0">
        {allowedTypes?.length ? allowedTypes.join(', ') : 'Images'}
      </p>

      <input
        ref={inputRef}
        type="file"
        className="d-none"
        multiple={multiple}
        disabled={disabled}
        accept={allowedTypes?.join(',')}
        onChange={handleInputChange}
      />
    </div>
  )
}
