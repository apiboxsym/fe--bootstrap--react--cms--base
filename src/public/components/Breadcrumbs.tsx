import { Link } from 'react-router-dom'

export type BreadcrumbItem = {
  id: string
  title: string
  href: string
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <nav aria-label="breadcrumb">
      <ol className="breadcrumb mb-0">
        {items.map((item, index) => (
          <li
            key={item.id}
            className={`breadcrumb-item${index === items.length - 1 ? ' active' : ''}`}
            aria-current={index === items.length - 1 ? 'page' : undefined}
          >
            {index === items.length - 1 ? (
              item.title
            ) : (
              <Link className="text-decoration-none" to={item.href}>
                {item.title}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
