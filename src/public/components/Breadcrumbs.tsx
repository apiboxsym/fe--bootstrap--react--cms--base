import { Link } from 'react-router-dom'

export type BreadcrumbItem = {
  id: string
  title: string
  href: string
  /** HTML `title` (tooltip) attribute for the rendered link, if any. */
  linkTitle?: string
  /** Renders as plain (non-linked) active text instead of a link. */
  isActive?: boolean
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <nav aria-label="breadcrumb">
      <ol className="breadcrumb mb-0">
        {items.map((item) => (
          <li
            key={item.id}
            className={`breadcrumb-item${item.isActive ? ' active' : ''}`}
            aria-current={item.isActive ? 'page' : undefined}
          >
            {item.isActive ? (
              item.title
            ) : (
              <Link className="text-decoration-none" to={item.href} title={item.linkTitle}>
                {item.title}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
