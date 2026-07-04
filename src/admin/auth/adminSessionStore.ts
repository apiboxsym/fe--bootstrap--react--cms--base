const SESSION_KEY = 'cms-admin-session'

export type StoredAdminSession = {
  token?: string
  mode: 'bearer' | 'cookie'
}

export function readAdminSession(): StoredAdminSession | null {
  const rawValue = window.localStorage.getItem(SESSION_KEY)

  if (!rawValue) {
    return null
  }

  try {
    return JSON.parse(rawValue) as StoredAdminSession
  } catch {
    window.localStorage.removeItem(SESSION_KEY)
    return null
  }
}

export function writeAdminSession(session: StoredAdminSession) {
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export function clearAdminSession() {
  window.localStorage.removeItem(SESSION_KEY)
}
