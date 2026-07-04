import { Route, Routes } from 'react-router-dom'
import { PublicLayout } from '@public/components/PublicLayout'
import { HomePage } from '@public/pages/HomePage'

export function PublicRouter() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
      </Route>
    </Routes>
  )
}
