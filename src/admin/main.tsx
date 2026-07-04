import React from 'react'
import ReactDOM from 'react-dom/client'
import { AdminApp } from './app/AdminApp'
import '../shared/styles/global.css'
import './app/admin.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AdminApp />
  </React.StrictMode>,
)
