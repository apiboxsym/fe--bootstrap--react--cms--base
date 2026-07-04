import { useEffect, useRef } from 'react'
import flatpickr from 'flatpickr'
import type { Instance } from 'flatpickr/dist/types/instance'
import 'flatpickr/dist/flatpickr.min.css'

type DateTimePickerProps = {
  value: string
  placeholder?: string
  onChange: (value: string) => void
}

function parseDateValue(value: string): Date | null {
  const normalized = value.trim()
  if (!normalized) {
    return null
  }

  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function DateTimePicker({
  value,
  placeholder,
  onChange,
}: DateTimePickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const pickerRef = useRef<Instance | null>(null)

  useEffect(() => {
    if (!inputRef.current) {
      return
    }

    const picker = flatpickr(inputRef.current, {
      enableTime: true,
      time_24hr: true,
      allowInput: true,
      altInput: true,
      altInputClass: 'form-control mt-2',
      altFormat: 'd.m.Y H:i',
      dateFormat: 'Z',
      onChange: (selectedDates) => {
        const nextDate = selectedDates[0]
        onChange(nextDate ? nextDate.toISOString() : '')
      },
      onClose: (_selectedDates, dateStr) => {
        if (!dateStr.trim()) {
          onChange('')
        }
      },
    })

    if (placeholder) {
      picker.input.placeholder = placeholder
      if (picker.altInput) {
        picker.altInput.placeholder = placeholder
      }
    }

    pickerRef.current = picker

    return () => {
      picker.destroy()
      pickerRef.current = null
    }
  }, [onChange, placeholder])

  useEffect(() => {
    const picker = pickerRef.current
    if (!picker) {
      return
    }

    const nextDate = parseDateValue(value)

    if (!nextDate) {
      picker.clear()
      return
    }

    const currentDate = picker.selectedDates[0]
    if (currentDate && currentDate.getTime() === nextDate.getTime()) {
      return
    }

    picker.setDate(nextDate, false)
  }, [value])

  return <input ref={inputRef} className="form-control mt-2" />
}
