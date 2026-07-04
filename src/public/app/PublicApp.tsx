import { BrowserRouter } from 'react-router-dom'
import { PublicRouter } from '@public/routes/PublicRouter'

export function PublicApp() {
  return (
    <BrowserRouter>
      <PublicRouter />
    </BrowserRouter>
  )
}
