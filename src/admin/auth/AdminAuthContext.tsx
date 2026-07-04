import {
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import {
  clearAdminSession,
  readAdminSession,
  writeAdminSession,
} from '@admin/auth/adminSessionStore'
import {
  createAdminAuthApi,
  type AdminUser,
} from '@admin/auth/adminAuthApi'
import {
  AdminAuthContext,
  type AdminAuthContextValue,
} from '@admin/auth/adminAuthContextValue'
import { getAppEnv } from '@shared/config/env'

type AuthStatus = 'checking' | 'authenticated' | 'anonymous'

export function AdminAuthProvider({ children }: PropsWithChildren) {
  const env = useMemo(() => getAppEnv(), [])
  const authApi = useMemo(() => createAdminAuthApi(env), [env])
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [token, setToken] = useState<string>()
  const [user, setUser] = useState<AdminUser>()
  const [error, setError] = useState<string>()

  useEffect(() => {
    let mounted = true
    const stored = readAdminSession()

    if (!stored) {
      setStatus('anonymous')
      return
    }

    void authApi
      .verify(stored.token)
      .then((currentUser) => {
        if (!mounted) {
          return
        }

        if (!currentUser) {
          clearAdminSession()
          setStatus('anonymous')
          return
        }

        setToken(stored.token)
        setUser(currentUser)
        setStatus('authenticated')
      })
      .catch(() => {
        if (!mounted) {
          return
        }

        clearAdminSession()
        setUser(undefined)
        setStatus('anonymous')
      })

    return () => {
      mounted = false
    }
  }, [authApi])

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      status,
      token,
      user,
      error,
      login: async (payload) => {
        setError(undefined)
        const session = await authApi.login(payload)
        const currentUser = await authApi.getCurrentUser(session.token)
        writeAdminSession(session)
        setToken(session.token)
        setUser(currentUser)
        setStatus('authenticated')
      },
      logout: () => {
        clearAdminSession()
        setToken(undefined)
        setUser(undefined)
        setError(undefined)
        setStatus('anonymous')
      },
    }),
    [authApi, error, status, token, user],
  )

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  )
}
