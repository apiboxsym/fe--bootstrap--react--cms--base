import { BrowserRouter } from 'react-router-dom'
import { PublicRouter } from '../routes/PublicRouter'

export function PublicApp() {
  return (
    <BrowserRouter>
      <PublicRouter />
    </BrowserRouter>
  )
}
