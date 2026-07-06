import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { MenuNode } from '../features/articles/publicMenuHelpers'

function HorizontalMenuItem({ node }: { node: MenuNode }) {
  const [open, setOpen] = useState(false)
  const itemRef = useRef<HTMLLIElement | null>(null)
  const hasChildren = node.children.length > 0

  useEffect(() => {
    if (!open) {
      return
    }

    function handlePointerDown(event: MouseEvent) {
      if (!(event.target instanceof Node)) {
        return
      }

      if (itemRef.current && !itemRef.current.contains(event.target)) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <li className="public-nav__item" ref={itemRef}>
      <div className="d-flex align-items-center">
        {node.isExternal ? (
          <a
            className="public-nav__link"
            href={node.href}
            target="_blank"
            rel="noopener noreferrer"
          >
            {node.title}
          </a>
        ) : (
          <Link className="public-nav__link" to={node.href}>
            {node.title}
          </Link>
        )}

        {hasChildren ? (
          <button
            type="button"
            className="public-nav__toggle"
            aria-expanded={open}
            aria-label={`Toggle ${node.title} submenu`}
            onClick={() => setOpen((current) => !current)}
          >
            ▾
          </button>
        ) : null}
      </div>

      {hasChildren && open ? (
        <ul className="public-nav__dropdown">
          {node.children.map((child) => (
            <HorizontalMenuItem key={child.id} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function PublicHorizontalMenu({ items }: { items: MenuNode[] }) {
  if (items.length === 0) {
    return null
  }

  return (
    <nav aria-label="Primary">
      <ul className="public-nav">
        {items.map((node) => (
          <HorizontalMenuItem key={node.id} node={node} />
        ))}
      </ul>
    </nav>
  )
}
