import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '../components/PublicLayout'
import { HomePage } from '../pages/HomePage'
import { ContentPage } from '../pages/ContentPage'

export function PublicRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="*" element={<ContentPage />} />
      </Route>
    </Routes>
  )
}
