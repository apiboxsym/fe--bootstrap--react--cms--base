import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import type { MenuNode } from '../features/articles/publicMenuHelpers'
import { getHomeTitle } from '../../shared/config/siteSettings'

function SidebarMenuItem({ node }: { node: MenuNode }) {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = node.children.length > 0

  return (
    <li className="public-sidebar__item">
      <div className="d-flex align-items-center">
        {node.isExternal ? (
          <a
            className="public-sidebar__link"
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {node.title}
          </a>
        ) : (
          <Link className="public-sidebar__link" to={node.href}>
            {node.title}
          </Link>
        )}

        {hasChildren ? (
          <button
            type="button"
            className="public-sidebar__toggle"
            aria-expanded={expanded}
            aria-label={`Toggle ${node.title} submenu`}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? '−' : '+'}
          </button>
        ) : null}
      </div>

      {hasChildren && expanded ? (
        <ul className="public-sidebar__submenu">
          {node.children.map((child) => (
            <SidebarMenuItem key={child.id} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function PublicSidebarMenu({ items }: { items: MenuNode[] }) {
  const location = useLocation()
  const isHomeActive = location.pathname === '/'

  return (
    <nav aria-label="Sections" className="public-card public-sidebar p-3">
      <ul className="public-sidebar__list">
        <li className="public-sidebar__item">
          <Link
            className={`public-sidebar__link${isHomeActive ? ' public-sidebar__link--active' : ''}`}
            to="/"
          >
            {getHomeTitle()}
          </Link>
        </li>

        {items.map((node) => (
          <SidebarMenuItem key={node.id} node={node} />
        ))}
      </ul>
    </nav>
  )
}
