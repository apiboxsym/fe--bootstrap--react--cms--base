import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '../components/AdminLayout'
import { AdminRoute } from '../components/AdminRoute'
import { DashboardPage } from '../pages/DashboardPage'
import { ArticlesPage } from '../pages/ArticlesPage'
import { SiteSettingsPage } from '../pages/SiteSettingsPage'
import { SiteSettingEditorPage } from '../pages/SiteSettingEditorPage'
import { HelpPage } from '../pages/HelpPage'
import { LoginPage } from '../pages/LoginPage'

const ArticleEditorPage = lazy(() =>
  import('../pages/ArticleEditorPage').then((module) => ({
    default: module.ArticleEditorPage,
  })),
)

export function AdminRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/articles" element={<ArticlesPage />} />
          <Route
            path="/articles/new"
            element={
              <Suspense
                fallback={
                  <section className="admin-panel p-4 p-lg-5">
                    <p className="text-secondary mb-0">Loading article editor...</p>
                  </section>
                }
              >
                <ArticleEditorPage />
              </Suspense>
            }
          />
          <Route
            path="/articles/:articleId"
            element={
              <Suspense
                fallback={
                  <section className="admin-panel p-4 p-lg-5">
                    <p className="text-secondary mb-0">Loading article editor...</p>
                  </section>
                }
              >
                <ArticleEditorPage />
              </Suspense>
            }
          />
          <Route path="/site-settings" element={<SiteSettingsPage />} />
          <Route path="/site-settings/create" element={<SiteSettingEditorPage />} />
          <Route path="/site-settings/:id" element={<SiteSettingEditorPage />} />
          <Route path="/site-settings/:id/edit" element={<SiteSettingEditorPage />} />
          <Route path="/help" element={<HelpPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  )
}
