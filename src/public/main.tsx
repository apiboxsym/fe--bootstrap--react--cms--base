import React from 'react'
import ReactDOM from 'react-dom/client'
import { PublicApp } from './app/PublicApp'
import '../shared/styles/global.css'
import './app/public.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <PublicApp />
  </React.StrictMode>,
)
