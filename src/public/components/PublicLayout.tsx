import { Link, Outlet } from 'react-router-dom'

export function PublicLayout() {
  return (
    <div className="public-app-shell">
      <header className="container py-4">
        <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
          <div>
            <p className="text-uppercase small text-secondary mb-1">CMS Public</p>
            <h1 className="h3 mb-0">Content Frontend</h1>
          </div>

          <nav className="d-flex gap-3">
            <Link className="text-decoration-none" to="/">
              Home
            </Link>
            <a className="text-decoration-none" href="/admin.html">
              Admin
            </a>
          </nav>
        </div>
      </header>

      <main className="container pb-5">
        <Outlet />
      </main>
    </div>
  )
}
