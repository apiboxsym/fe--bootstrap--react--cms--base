import { useCallback } from 'react'
import { HttpError } from '../../shared/types/http'
import { useAdminAuth } from './useAdminAuth'

export function useAdminApiErrorHandler() {
  const { logout } = useAdminAuth()

  return useCallback(
    (error: unknown, fallbackMessage: string): string | null => {
      if (error instanceof HttpError && error.status === 401) {
        logout()
        return null
      }

      if (error instanceof Error && error.message) {
        return error.message
      }

      return fallbackMessage
    },
    [logout],
  )
}
