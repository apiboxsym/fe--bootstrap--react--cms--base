import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  buildMenuNodeHref,
  isExternalMenuNode,
  type MenuNode,
} from '../features/articles/publicMenuHelpers'

function SidebarMenuItem({ node }: { node: MenuNode }) {
  const [expanded, setExpanded] = useState(false)
  const hasChildren = node.children.length > 0
  const href = buildMenuNodeHref(node)

  return (
    <li className="public-sidebar__item">
      <div className="d-flex align-items-center">
        {isExternalMenuNode(node) ? (
          <a
            className="public-sidebar__link"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {node.title}
          </a>
        ) : (
          <Link className="public-sidebar__link" to={href}>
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
  if (items.length === 0) {
    return null
  }

  return (
    <nav aria-label="Sections" className="public-card public-sidebar p-3">
      <ul className="public-sidebar__list">
        {items.map((node) => (
          <SidebarMenuItem key={node.id} node={node} />
        ))}
      </ul>
    </nav>
  )
}
