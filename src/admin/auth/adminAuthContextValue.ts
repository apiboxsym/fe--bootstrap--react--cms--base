import { createContext } from 'react'
import type { AdminUser, LoginPayload } from '@admin/auth/adminAuthApi'

type AuthStatus = 'checking' | 'authenticated' | 'anonymous'

export type AdminAuthContextValue = {
  status: AuthStatus
  token?: string
  user?: AdminUser
  error?: string
  login: (payload: LoginPayload) => Promise<void>
  logout: () => void
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)
