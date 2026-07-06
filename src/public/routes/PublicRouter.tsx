import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '../components/PublicLayout'
import { HomePage } from '../pages/HomePage'
import { ContentPage } from '../pages/ContentPage'
import { getPagesUrlSegment } from '../../shared/config/settings'

export function PublicRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path={`/${getPagesUrlSegment()}/*`} element={<ContentPage />} />
      </Route>
    </Routes>
  )
}
