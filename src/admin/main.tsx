import React from 'react'
import ReactDOM from 'react-dom/client'
import { AdminApp } from '@admin/app/AdminApp'
import '@shared/styles/global.css'
import '@admin/app/admin.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AdminApp />
  </React.StrictMode>,
)
