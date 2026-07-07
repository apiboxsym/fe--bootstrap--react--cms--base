import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '../components/PublicLayout'
import { HomePage } from '../pages/HomePage'
import { ContentPage } from '../pages/ContentPage'
import { SearchPage } from '../pages/SearchPage'

export function PublicRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="*" element={<ContentPage />} />
      </Route>
    </Routes>
  )
}
