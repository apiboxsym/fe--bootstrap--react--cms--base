import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '../components/AdminLayout'
import { AdminRoute } from '../components/AdminRoute'
import { DashboardPage } from '../pages/DashboardPage'
import { ArticlesPage } from '../pages/ArticlesPage'
import { LoginPage } from '../pages/LoginPage'

export function AdminRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/articles" element={<ArticlesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  )
}
