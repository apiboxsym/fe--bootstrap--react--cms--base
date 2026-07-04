import React from 'react'
import ReactDOM from 'react-dom/client'
import { PublicApp } from '@public/app/PublicApp'
import '@shared/styles/global.css'
import '@public/app/public.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PublicApp />
  </React.StrictMode>,
)
