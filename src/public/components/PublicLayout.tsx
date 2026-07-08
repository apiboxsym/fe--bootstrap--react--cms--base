import { useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import {
  createPublicArticlesApi,
  type PublicArticleRecord,
} from '../features/articles/publicArticlesApi'
import {
  buildMenuTree,
  buildStaticMenuNodes,
  type MenuNode,
} from '../features/articles/publicMenuHelpers'
import {
  getHomeTitle,
  getShowPageLoadingModal,
  getSiteName,
  getVerticalMenuType,
} from '../../shared/config/siteSettings'
import { PublicNavbar } from './PublicNavbar'
import { PublicSidebarMenu } from './PublicSidebarMenu'
import { PublicSidebarAccordionMenu } from './PublicSidebarAccordionMenu'
import { PublicFooter } from './PublicFooter'
import { LoadingModal } from './LoadingModal'
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs'
import { PublicSearchForm } from './PublicSearchForm'

type MenuState = {
  articles: PublicArticleRecord[]
  horizontal: MenuNode[]
  vertical: MenuNode[]
  footer: MenuNode[]
}

const emptyMenus: MenuState = { articles: [], horizontal: [], vertical: [], footer: [] }

export type PublicLayoutOutletContext = {
  setBreadcrumbTail: (items: BreadcrumbItem[]) => void
  setPageTitle: (title: string) => void
}

export function PublicLayout() {
  const location = useLocation()
  const articlesApi = useMemo(() => createPublicArticlesApi(), [])
  const [menus, setMenus] = useState<MenuState>(emptyMenus)
  const [menusLoading, setMenusLoading] = useState(true)
  const [breadcrumbTail, setBreadcrumbTail] = useState<BreadcrumbItem[]>([])
  const [pageTitle, setPageTitle] = useState('')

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
          horizontal: [
            ...buildMenuTree(articles, 'showInHorizontalMenu'),
            ...buildStaticMenuNodes('top_menu'),
          ],
          vertical: [
            ...buildMenuTree(articles, 'showInVerticalMenu'),
            ...buildStaticMenuNodes('vertical_menu'),
          ],
          footer: [...buildMenuTree(articles, 'showInFooterMenu'), ...buildStaticMenuNodes('footer')],
        })
      })
      .catch(() => {
        if (!cancelled) {
          setMenus(emptyMenus)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setMenusLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [articlesApi])

  const isHome = location.pathname === '/'
  const homeItem: BreadcrumbItem = isHome
    ? { id: 'home', title: getHomeTitle(), href: '/', isActive: true }
    : { id: 'home', title: getHomeTitle(), href: '/', linkTitle: getSiteName() }
  const breadcrumbItems = [homeItem, ...breadcrumbTail]

  return (
    <div className="public-app-shell d-flex flex-column min-vh-100">
      <LoadingModal open={getShowPageLoadingModal() && menusLoading} />
      <PublicNavbar items={menus.horizontal} />

      <div className="container pt-4">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      <div className="container flex-grow-1 pt-3 pb-4">
        <div className="public-layout__grid">
          <div className="public-layout__search">
            <PublicSearchForm />
          </div>

          {pageTitle ? <h1 className="public-layout__title mb-0">{pageTitle}</h1> : null}

          <aside className="public-layout__sidebar">
            {getVerticalMenuType() === 'accordion' ? (
              <PublicSidebarAccordionMenu articles={menus.articles} />
            ) : (
              <PublicSidebarMenu items={menus.vertical} />
            )}
          </aside>

          <main className="public-layout__content d-grid gap-4 align-content-start">
            <Outlet context={{ setBreadcrumbTail, setPageTitle } satisfies PublicLayoutOutletContext} />
          </main>
        </div>
      </div>

      <PublicFooter items={menus.footer} />
    </div>
  )
}
