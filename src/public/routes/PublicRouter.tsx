import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '../components/PublicLayout'
import { HomePage } from '../pages/HomePage'
import { ContentPage } from '../pages/ContentPage'
import { SearchPage } from '../pages/SearchPage'
import { SitemapPage } from '../pages/SitemapPage'

export function PublicRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="sitemap.html" element={<SitemapPage />} />
        <Route path="*" element={<ContentPage />} />
      </Route>
    </Routes>
  )
}
