export type AdminAuthMode = 'bearer' | 'cookie'

export type AppEnv = {
  apiBaseUrl: string
  backendBaseUrl: string
  backendPort: string
  adminLoginPath?: string
  adminSessionPath?: string
  adminAuthMode: AdminAuthMode
}

function normalizeOptional(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function normalizeAuthMode(value: string | undefined): AdminAuthMode {
  return value === 'cookie' ? 'cookie' : 'bearer'
}

function deriveLocalBackendOrigin(backendPort: string): string {
  if (typeof window === 'undefined') {
    return ''
  }

  const { hostname, protocol, origin } = window.location

  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return `${protocol}//${hostname}:${backendPort}`
  }

  return origin
}

function deriveBackendBaseUrl(apiBaseUrl: string, backendPort: string): string {
  if (!apiBaseUrl) {
    return deriveLocalBackendOrigin(backendPort)
  }

  try {
    const url = new URL(apiBaseUrl)
    return url.origin
  } catch {
    return deriveLocalBackendOrigin(backendPort)
  }
}

export function getAppEnv(): AppEnv {
  const apiBaseUrl =
    normalizeOptional(import.meta.env.VITE_CMS_API_BASE_URL) ?? ''
  const backendPort =
    normalizeOptional(import.meta.env.VITE_BACKEND_PORT) ?? '8000'

  return {
    apiBaseUrl,
    backendPort,
    backendBaseUrl:
      normalizeOptional(import.meta.env.VITE_BACKEND_BASE_URL) ??
      deriveBackendBaseUrl(apiBaseUrl, backendPort),
    adminLoginPath: normalizeOptional(import.meta.env.VITE_ADMIN_LOGIN_PATH),
    adminSessionPath: normalizeOptional(import.meta.env.VITE_ADMIN_SESSION_PATH),
    adminAuthMode: normalizeAuthMode(import.meta.env.VITE_ADMIN_AUTH_MODE),
  }
}
