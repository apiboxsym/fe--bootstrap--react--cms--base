import { BrowserRouter } from 'react-router-dom'
import { AdminAuthProvider } from '@admin/auth/AdminAuthContext'
import { AdminRouter } from '@admin/routes/AdminRouter'

export function AdminApp() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <AdminRouter />
      </AdminAuthProvider>
    </BrowserRouter>
  )
}
