import { Link } from 'react-router-dom'
import {
  buildMenuNodeHref,
  isExternalMenuNode,
  type MenuNode,
} from '../features/articles/publicMenuHelpers'

function FooterMenuItem({ node }: { node: MenuNode }) {
  const href = buildMenuNodeHref(node)

  return (
    <li className="public-footer__item">
      {isExternalMenuNode(node) ? (
        <a
          className="public-footer__link"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {node.title}
        </a>
      ) : (
        <Link className="public-footer__link" to={href}>
          {node.title}
        </Link>
      )}

      {node.children.length > 0 ? (
        <ul className="public-footer__submenu">
          {node.children.map((child) => (
            <FooterMenuItem key={child.id} node={child} />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function PublicFooter({ items }: { items: MenuNode[] }) {
  return (
    <footer className="public-footer">
      <div className="container py-4">
        {items.length > 0 ? (
          <nav aria-label="Footer">
            <ul className="public-footer__list">
              {items.map((node) => (
                <FooterMenuItem key={node.id} node={node} />
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </footer>
  )
}
