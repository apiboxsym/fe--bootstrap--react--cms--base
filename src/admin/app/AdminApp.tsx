import { BrowserRouter } from 'react-router-dom'
import { AdminAuthProvider } from '../auth/AdminAuthContext'
import { AdminRouter } from '../routes/AdminRouter'

export function AdminApp() {
  return (
    <BrowserRouter>
      <AdminAuthProvider>
        <AdminRouter />
      </AdminAuthProvider>
    </BrowserRouter>
  )
}
