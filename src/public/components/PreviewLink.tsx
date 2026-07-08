import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { buildArticleHref } from '../features/articles/publicMenuHelpers'
import type { PublicArticleRecord } from '../features/articles/publicArticlesApi'

export function PreviewLink({
  article,
  className,
  children,
}: {
  article: PublicArticleRecord
  className?: string
  children: ReactNode
}) {
  const href = buildArticleHref(article)
  const isExternal = article.type === 'external_url' && Boolean(article.url)

  if (isExternal) {
    return (
      <a href={href} title={article.title} className={className} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    )
  }

  return (
    <Link to={href} title={article.title} className={className}>
      {children}
    </Link>
  )
}
