import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '@admin/auth/useAdminAuth'

export function AdminRoute() {
  const location = useLocation()
  const { status } = useAdminAuth()

  if (status === 'checking') {
    return (
      <div className="admin-app-shell d-flex min-vh-100 align-items-center justify-content-center">
        <div className="admin-panel p-4 text-center">
          <div className="spinner-border text-secondary" role="status" />
          <p className="mb-0 mt-3 text-secondary">Checking admin session…</p>
        </div>
      </div>
    )
  }

  if (status !== 'authenticated') {
    return (
      <Navigate
        replace
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
      />
    )
  }

  return <Outlet />
}
