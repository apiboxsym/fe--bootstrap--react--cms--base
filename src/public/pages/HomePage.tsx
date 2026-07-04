const publicFeatures = [
  'Content-first public structure with no admin auth coupling',
  'Shared API/config access without leaking admin runtime concerns',
  'SSR-friendly feature separation for a later migration path',
]

export function HomePage() {
  return (
    <section className="row g-4 align-items-stretch py-4 py-lg-5">
      <div className="col-12 col-lg-7">
        <article className="public-card h-100 p-4 p-lg-5">
          <p className="text-uppercase small text-secondary mb-2">Public App</p>
          <h2 className="display-5 mb-3">Frontend shell for content pages</h2>
          <p className="lead text-secondary mb-4">
            The public frontend remains independent from admin concerns while
            keeping a path open for SSR and stronger SEO delivery later.
          </p>
          <a className="btn btn-dark btn-lg" href="/admin.html">
            Open admin shell
          </a>
        </article>
      </div>

      <div className="col-12 col-lg-5">
        <article className="public-card h-100 p-4 p-lg-5">
          <h3 className="h4 mb-3">Current baseline</h3>
          <ul className="mb-0 ps-3 d-grid gap-2">
            {publicFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  )
}
