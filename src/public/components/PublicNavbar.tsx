import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getLogoUrl, getSiteName } from '../../shared/config/siteSettings'
import { PublicHorizontalMenu } from './PublicHorizontalMenu'
import type { MenuNode } from '../features/articles/publicMenuHelpers'

export function PublicNavbar({ items }: { items: MenuNode[] }) {
  const siteName = getSiteName()
  const logoUrl = getLogoUrl()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="public-navbar">
      <div className="container d-flex flex-wrap align-items-center justify-content-between gap-3 py-3">
        <Link className="public-navbar__brand" to="/">
          {logoUrl ? (
            <img src={logoUrl} alt={siteName} title={siteName} className="public-navbar__logo" />
          ) : (
            <span title={siteName}>{siteName}</span>
          )}
        </Link>

        {items.length > 0 ? (
          <button
            type="button"
            className="navbar-toggler public-navbar__toggle"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation"
            onClick={() => setMenuOpen((current) => !current)}
          >
            <span className="navbar-toggler-icon" />
          </button>
        ) : null}

        <div className={`public-navbar__menu-wrapper${menuOpen ? ' show' : ''}`}>
          <PublicHorizontalMenu items={items} />
        </div>
      </div>
    </header>
  )
}
