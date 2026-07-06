import type { PublicArticleRecord } from './publicArticlesApi'

export type MenuFlag = 'showInHorizontalMenu' | 'showInVerticalMenu' | 'showInFooterMenu'

export type MenuNode = {
  id: string
  title: string
  slug: string | null
  type: 'page' | 'section' | 'external_url' | null
  url: string | null
  children: MenuNode[]
}

function parseIdFromIri(iri?: string): string | undefined {
  if (!iri) {
    return undefined
  }

  const match = iri.match(/\/articles\/([^/]+)\/?$/)
  return match?.[1]
}

function resolveArticleId(article: PublicArticleRecord): string {
  return article.id ?? parseIdFromIri(article['@id']) ?? article['@id']
}

function resolveParentId(parent: PublicArticleRecord['parent']): string | undefined {
  if (!parent) {
    return undefined
  }

  if (typeof parent === 'string') {
    return parseIdFromIri(parent)
  }

  return resolveArticleId(parent)
}

function toMenuNode(article: PublicArticleRecord): MenuNode {
  return {
    id: resolveArticleId(article),
    title: article.title,
    slug: article.slug ?? null,
    type: article.type ?? null,
    url: article.url ?? null,
    children: [],
  }
}

function sortByPosition(
  nodes: MenuNode[],
  positionById: Map<string, number>,
): MenuNode[] {
  return [...nodes]
    .sort((a, b) => (positionById.get(a.id) ?? 0) - (positionById.get(b.id) ?? 0))
    .map((node) => ({
      ...node,
      children: sortByPosition(node.children, positionById),
    }))
}

export function buildMenuTree(articles: PublicArticleRecord[], flag: MenuFlag): MenuNode[] {
  const flagged = articles.filter((article) => Boolean(article[flag]))
  const nodesById = new Map<string, MenuNode>()
  const positionById = new Map<string, number>()

  for (const article of flagged) {
    nodesById.set(resolveArticleId(article), toMenuNode(article))
  }

  const roots: MenuNode[] = []

  for (const article of flagged) {
    const id = resolveArticleId(article)
    const node = nodesById.get(id)
    if (!node) {
      continue
    }

    positionById.set(id, article.position ?? 0)

    const parentId = resolveParentId(article.parent)
    const parentNode = parentId ? nodesById.get(parentId) : undefined

    if (parentNode) {
      parentNode.children.push(node)
    } else {
      roots.push(node)
    }
  }

  return sortByPosition(roots, positionById)
}

export function buildMenuNodeHref(node: MenuNode): string {
  if (node.type === 'external_url' && node.url) {
    return node.url
  }

  return node.slug ? `/${node.slug}` : '/'
}

export function isExternalMenuNode(node: MenuNode): boolean {
  return node.type === 'external_url' && Boolean(node.url)
}
