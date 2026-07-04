import { createHttpClient } from '../../shared/api/httpClient'
import type { AdminAuthMode, AppEnv } from '../../shared/config/env'

export type LoginPayload = {
  email: string
  password: string
}

export type LoginResult = {
  token: string
  mode: AdminAuthMode
}

export type AdminUser = {
  id?: string
  email?: string
  [key: string]: unknown
}

function extractBearerToken(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') {
    return undefined
  }

  const record = payload as Record<string, unknown>
  const tokenKeys = ['token', 'access_token', 'jwt'] as const

  for (const key of tokenKeys) {
    const candidate = record[key]
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate
    }
  }

  return undefined
}

export function createAdminAuthApi(env: AppEnv) {
  const request = createHttpClient(env.backendBaseUrl)
  const loginPath = env.adminLoginPath ?? '/admin/login'
  const sessionPath = env.adminSessionPath ?? '/admin/me'

  return {
    async login(payload: LoginPayload): Promise<LoginResult> {
      if (!env.backendBaseUrl) {
        throw new Error(
          'Backend base URL is not configured for admin auth. Set VITE_BACKEND_BASE_URL or VITE_CMS_API_BASE_URL, or open the frontend from the backend origin.',
        )
      }

      const response = await request<unknown>(loginPath, {
        method: 'POST',
        body: payload,
        credentials: env.adminAuthMode === 'cookie' ? 'include' : undefined,
      })

      const token = extractBearerToken(response)
      if (!token) {
        throw new Error(
          'Login succeeded but no bearer token was found in response payload.',
        )
      }

      return {
        token,
        mode: env.adminAuthMode,
      }
    },

    async getCurrentUser(token: string): Promise<AdminUser> {
      return request<AdminUser>(sessionPath, {
        credentials: env.adminAuthMode === 'cookie' ? 'include' : undefined,
        token,
      })
    },

    async verify(token?: string): Promise<AdminUser | null> {
      if (!token) {
        return null
      }

      return this.getCurrentUser(token)
    },
  }
}
