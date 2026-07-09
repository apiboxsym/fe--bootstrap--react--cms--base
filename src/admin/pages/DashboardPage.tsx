import { useAdminAuth } from '../auth/useAdminAuth'

const dashboardCards = [
  {
    title: 'Articles',
    body: 'Manage the site’s content tree — sections, pages, and external links.',
  },
  {
    title: 'Site Settings',
    body: 'Configure SEO, menus, pagination, and other site-wide behavior.',
  },
]

export function DashboardPage() {
  const { user } = useAdminAuth()

  return (
    <div className="d-grid gap-4">
      <section className="admin-panel p-4 p-lg-5">
        <div className="d-flex flex-column flex-lg-row gap-3 justify-content-between align-items-lg-end">
          <div>
            <p className="text-uppercase small text-secondary mb-2">
              Admin Dashboard
            </p>
            <h2 className="display-6 mb-2">Operational baseline</h2>
            {user?.email ? (
              <p className="small text-secondary mb-0 mt-3">
                Current admin session: {user.email}
              </p>
            ) : null}
          </div>
        </div>
      </section>

      <section className="row g-4">
        {dashboardCards.map((card) => (
          <div className="col-12 col-xl-4" key={card.title}>
            <article className="admin-panel admin-metric p-4">
              <h3 className="h5">{card.title}</h3>
              <p className="text-secondary mb-0">{card.body}</p>
            </article>
          </div>
        ))}
      </section>
    </div>
  )
}
