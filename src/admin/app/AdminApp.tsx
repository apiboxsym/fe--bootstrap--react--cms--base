import { HashRouter } from 'react-router-dom'
import { AdminAuthProvider } from '../auth/AdminAuthContext'
import { AdminRouter } from '../routes/AdminRouter'

export function AdminApp() {
  return (
    <HashRouter>
      <AdminAuthProvider>
        <AdminRouter />
      </AdminAuthProvider>
    </HashRouter>
  )
}
