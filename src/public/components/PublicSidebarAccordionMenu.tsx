import { Link, useLocation } from 'react-router-dom'
import {
  buildAccordionMenuItems,
  buildStaticMenuNodes,
  extractSlugFromPath,
} from '../features/articles/publicMenuHelpers'
import type { PublicArticleRecord } from '../features/articles/publicArticlesApi'
import { getHomeTitle } from '../../shared/config/siteSettings'

export function PublicSidebarAccordionMenu({
  articles,
}: {
  articles: PublicArticleRecord[]
}) {
  const location = useLocation()
  const isHome = location.pathname === '/'
  const currentSlug = isHome ? null : extractSlugFromPath(location.pathname)
  const items = [...buildAccordionMenuItems(articles, currentSlug), ...buildStaticMenuNodes('vertical_menu')]

  return (
    <nav aria-label="Sections" className="public-card public-sidebar p-3">
      <ul className="public-sidebar__list">
        <li className="public-sidebar__item">
          <Link
            className={`public-sidebar__link${isHome ? ' public-sidebar__link--active' : ''}`}
            to="/"
          >
            {getHomeTitle()}
          </Link>
        </li>

        {items.map((node) => (
          <li className="public-sidebar__item" key={node.id}>
            {node.isActive ? (
              <span className="public-sidebar__link public-sidebar__link--active">
                {node.title}
              </span>
            ) : node.isExternal ? (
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
          </li>
        ))}
      </ul>
    </nav>
  )
}
