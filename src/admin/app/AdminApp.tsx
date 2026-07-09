import { useEffect, useState } from 'react'
import { HashRouter } from 'react-router-dom'
import { AdminAuthProvider } from '../auth/AdminAuthContext'
import { AdminRouter } from '../routes/AdminRouter'
import { loadSiteSettings, type SiteSettingsStatus } from '../../shared/config/siteSettings'
import { initI18n } from '../i18n/i18n'

export function AdminApp() {
  const [status, setStatus] = useState<SiteSettingsStatus>('loading')

  useEffect(() => {
    loadSiteSettings()
      .then(() => initI18n())
      .then(() => setStatus('ready'))
      .catch(() => setStatus('error'))
  }, [])

  if (status === 'error') {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center min-vh-100 text-center p-4">
        <h1 className="h4 mb-2">Something went wrong</h1>
        <p className="text-secondary mb-0">
          Unable to load site settings. Please try reloading the page.
        </p>
      </div>
    )
  }

  if (status !== 'ready') {
    return (
      <div className="d-flex align-items-center justify-content-center min-vh-100">
        <span className="spinner-border" role="status" aria-hidden="true" />
      </div>
    )
  }

  return (
    <HashRouter>
      <AdminAuthProvider>
        <AdminRouter />
      </AdminAuthProvider>
    </HashRouter>
  )
}
