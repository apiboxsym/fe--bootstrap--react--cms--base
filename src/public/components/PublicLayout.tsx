import { useEffect, useMemo, useState } from 'react'
import { Outlet } from 'react-router-dom'
import {
  createPublicArticlesApi,
  type PublicArticleRecord,
} from '../features/articles/publicArticlesApi'
import { buildMenuTree, type MenuNode } from '../features/articles/publicMenuHelpers'
import { getVerticalMenuType } from '../../shared/config/settings'
import { PublicNavbar } from './PublicNavbar'
import { PublicSidebarMenu } from './PublicSidebarMenu'
import { PublicSidebarAccordionMenu } from './PublicSidebarAccordionMenu'
import { PublicFooter } from './PublicFooter'

type MenuState = {
  articles: PublicArticleRecord[]
  horizontal: MenuNode[]
  vertical: MenuNode[]
  footer: MenuNode[]
}

const emptyMenus: MenuState = { articles: [], horizontal: [], vertical: [], footer: [] }

export function PublicLayout() {
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const [menus, setMenus] = useState<MenuState>(emptyMenus)

  useEffect(() => {
    let cancelled = false

    void articlesApi
      .getPublishedArticles()
      .then((articles) => {
        if (cancelled) {
          return
        }

        setMenus({
          articles,
          horizontal: buildMenuTree(articles, 'showInHorizontalMenu'),
          vertical: buildMenuTree(articles, 'showInVerticalMenu'),
          footer: buildMenuTree(articles, 'showInFooterMenu'),
        })
      })
      .catch(() => {
        if (!cancelled) {
          setMenus(emptyMenus)
        }
      })

    return () => {
      cancelled = true
    }
  }, [articlesApi])

  return (
    <div className="public-app-shell d-flex flex-column min-vh-100">
      <PublicNavbar items={menus.horizontal} />

      <div className="container flex-grow-1 d-flex flex-column flex-lg-row gap-4 py-4">
        <aside className="public-layout__sidebar">
          {getVerticalMenuType() === 'accordion' ? (
            <PublicSidebarAccordionMenu articles={menus.articles} />
          ) : (
            <PublicSidebarMenu items={menus.vertical} />
          )}
        </aside>

        <main className="public-layout__content flex-grow-1 d-grid gap-4">
          <Outlet />
        </main>
      </div>

      <PublicFooter items={menus.footer} />
    </div>
  )
}
