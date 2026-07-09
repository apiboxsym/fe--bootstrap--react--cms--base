import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BoxArrowRight } from 'react-bootstrap-icons'
import { useAdminAuth } from '../auth/useAdminAuth'
import { SystemSettingsRepairPrompt } from './SystemSettingsRepairPrompt'
import { IconButton } from './IconButton'

export function AdminLayout() {
  const { logout, user } = useAdminAuth()
  const [navOpen, setNavOpen] = useState(false)
  const { t } = useTranslation()

  return (
    <div className="admin-app-shell">
      <SystemSettingsRepairPrompt />

      <div className="container-fluid">
        <div className="row min-vh-100">
          <aside className="admin-sidebar col-12 col-lg-3 col-xl-2 p-4">
            <div className="d-flex align-items-start justify-content-between mb-4">
              <div>
                <p className="text-uppercase small mb-2 opacity-75">CMS Admin</p>
                <h1 className="h4 mb-0">Operations Console</h1>
                {user?.email ? (
                  <p className="small opacity-75 mt-2 mb-0">{user.email}</p>
                ) : null}
              </div>

              <button
                type="button"
                className="navbar-toggler admin-sidebar__toggle"
                aria-expanded={navOpen}
                aria-label="Toggle navigation"
                onClick={() => setNavOpen((current) => !current)}
              >
                <span className="navbar-toggler-icon" />
              </button>
            </div>

            <div className={`admin-sidebar__nav-wrapper${navOpen ? ' show' : ''}`}>
              <nav className="nav nav-pills flex-column gap-2">
                <NavLink className="nav-link rounded-3 px-3 py-2" to="/">
                  Dashboard
                </NavLink>
                <NavLink className="nav-link rounded-3 px-3 py-2" to="/articles">
                  Articles
                </NavLink>
                <NavLink className="nav-link rounded-3 px-3 py-2" to="/site-settings">
                  Settings
                </NavLink>
                <NavLink className="nav-link rounded-3 px-3 py-2" to="/help">
                  Help
                </NavLink>
              </nav>

              <IconButton
                icon={BoxArrowRight}
                label={t('nav.logout')}
                className="btn btn-outline-light mt-4"
                onClick={logout}
              />
            </div>
          </aside>

          <main className="col-12 col-lg-9 col-xl-10 p-3 p-lg-4 p-xl-4">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
