import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '@admin/components/AdminLayout'
import { AdminRoute } from '@admin/components/AdminRoute'
import { DashboardPage } from '@admin/pages/DashboardPage'
import { LoginPage } from '@admin/pages/LoginPage'
import { ResourcesPage } from '@admin/pages/ResourcesPage'

export function AdminRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  )
}
