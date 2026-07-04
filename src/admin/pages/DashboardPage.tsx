import { useAdminAuth } from '../auth/useAdminAuth'

const dashboardCards = [
  {
    title: 'Authenticated Shell',
    body: 'Route guards, login flow, and session bootstrap are isolated inside the admin app.',
  },
  {
    title: 'Articles Ready',
    body: 'The first protected CRUD resource now reads the article collection using the authenticated API contract.',
  },
  {
    title: 'Workflow Capacity',
    body: 'The shell is structured for dashboards, relation flows, and bulk actions beyond plain CRUD.',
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
            <p className="text-secondary mb-0">
              This shell now includes the first authenticated CRUD resource and
              leaves room for future custom workflows.
            </p>
            {user?.email ? (
              <p className="small text-secondary mb-0 mt-3">
                Current admin session: {user.email}
              </p>
            ) : null}
          </div>

          <div className="text-secondary small">
            Auth contract is wired to `POST /admin/login` and `GET /admin/me`.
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
