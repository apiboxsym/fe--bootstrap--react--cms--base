import {
  getIsPageShortUrl,
  getIsSectionShortUrl,
  getStaticMenuLinks,
} from '../../../shared/config/siteSettings.ts'
import type { StaticMenuPosition } from '../../../shared/config/siteSettingsApi.ts'
import type { BreadcrumbItem } from '../../components/Breadcrumbs'
import type { PublicArticleRecord } from './publicArticlesApi'

export type MenuFlag = 'showInHorizontalMenu' | 'showInVerticalMenu' | 'showInFooterMenu'

export type MenuNode = {
  id: string
  title: string
  href: string
  isExternal: boolean
  isActive?: boolean
  children: MenuNode[]
}

function parseIdFromIri(iri?: string): string | undefined {
  if (!iri) {
    return undefined
  }

  const match = iri.match(/\/articles\/([^/]+)\/?$/)
  return match?.[1]
}

export function resolveArticleId(article: PublicArticleRecord): string {
  return article.id ?? parseIdFromIri(article['@id']) ?? article['@id']
}

export function resolveParentId(parent: PublicArticleRecord['parent']): string | undefined {
  if (!parent) {
    return undefined
  }

  if (typeof parent === 'string') {
    return parseIdFromIri(parent)
  }

  return resolveArticleId(parent)
}

/**
 * Builds the public URL for an article at the site root — `section` and
 * `page` articles share the same unprefixed path shape, distinguished only
 * by the trailing `.html` on pages. Each type has its own short-vs-nested
 * toggle (`isPageShortUrl`/`isSectionShortUrl`): nested includes the full
 * `parentChain` ancestor slugs, short drops them and uses only the article's
 * own slug. `external_url` articles use their raw `url` instead.
 */
export function buildArticleHref(article: PublicArticleRecord): string {
  if (article.type === 'external_url' && article.url) {
    return article.url
  }

  const isPage = article.type === 'page'
  const useShort = isPage ? getIsPageShortUrl() : getIsSectionShortUrl()

  const ancestorSlugs = useShort
    ? []
    : (article.parentChain ?? [])
        .map((item) => item.slug)
        .filter((slug): slug is string => Boolean(slug))

  const segments = article.slug ? [...ancestorSlugs, article.slug] : ancestorSlugs

  if (segments.length === 0) {
    return '/'
  }

  const suffix = isPage ? '.html' : ''

  return `/${segments.join('/')}${suffix}`
}

function toMenuNode(article: PublicArticleRecord): MenuNode {
  return {
    id: resolveArticleId(article),
    title: article.title,
    href: buildArticleHref(article),
    isExternal: article.type === 'external_url' && Boolean(article.url),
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

/**
 * Extracts the lookup slug from a matched route path: the last non-empty
 * path segment, with a trailing `.html` stripped if present. Works
 * regardless of URL depth (short or nested style) since resolution always
 * only needs the article's own slug.
 */
export function extractSlugFromPath(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean)
  const last = segments[segments.length - 1] ?? ''

  return last.endsWith('.html') ? last.slice(0, -'.html'.length) : last
}

/**
 * Builds the `... > active` breadcrumb tail for a content page — one crumb
 * per `parentChain` ancestor (always a `section`, so its link follows the
 * same section URL rules as `buildArticleHref`), and the current article as
 * the trailing, non-linked active crumb. The leading home crumb is not
 * included here — `PublicLayout` owns it, since it is shown on every page
 * (including the home page itself), not just content pages.
 */
export function buildBreadcrumbTailItems(article: PublicArticleRecord): BreadcrumbItem[] {
  const items: BreadcrumbItem[] = []

  const shortSection = getIsSectionShortUrl()
  const cumulativeSlugs: string[] = []

  for (const ancestor of article.parentChain ?? []) {
    cumulativeSlugs.push(ancestor.slug)
    const segments = shortSection ? [ancestor.slug] : [...cumulativeSlugs]

    items.push({
      id: ancestor.id,
      title: ancestor.title,
      href: `/${segments.join('/')}`,
    })
  }

  items.push({
    id: resolveArticleId(article),
    title: article.title,
    href: buildArticleHref(article),
    isActive: true,
  })

  return items
}

/**
 * Builds the route-driven `accordion` vertical menu state: a pure function
 * of the current page, not a click-driven expand/collapse state machine.
 *
 * - `currentSlug` falsy (home): every `isRoot && showInVerticalMenu` article,
 *   flat, sorted by `position`.
 * - Otherwise: resolves the current article by slug from the **full**
 *   article list (regardless of its own `showInVerticalMenu` flag, since the
 *   current page is always "shown" as the active item), then returns that
 *   article as an active node followed by its direct
 *   `showInVerticalMenu=true` children, sorted by `position`. Ancestors and
 *   siblings are intentionally dropped — this menu has no memory beyond the
 *   current page.
 * - Falls back to the home/root list if the slug doesn't match any article.
 */
export function buildAccordionMenuItems(
  articles: PublicArticleRecord[],
  currentSlug: string | null,
): MenuNode[] {
  const byPosition = (a: PublicArticleRecord, b: PublicArticleRecord) =>
    (a.position ?? 0) - (b.position ?? 0)

  const buildRootItems = (): MenuNode[] =>
    articles
      .filter((article) => article.isRoot && article.showInVerticalMenu)
      .sort(byPosition)
      .map((article) => toMenuNode(article))

  if (!currentSlug) {
    return buildRootItems()
  }

  const current = articles.find((article) => article.slug === currentSlug)
  if (!current) {
    return buildRootItems()
  }

  const currentId = resolveArticleId(current)
  const children = articles
    .filter(
      (article) =>
        article.showInVerticalMenu && resolveParentId(article.parent) === currentId,
    )
    .sort(byPosition)
    .map((article) => toMenuNode(article))

  return [{ ...toMenuNode(current), isActive: true }, ...children]
}

export type HomePreviewItem =
  | { kind: 'page'; article: PublicArticleRecord }
  | { kind: 'section'; article: PublicArticleRecord; children: PublicArticleRecord[] }

type HomeFlag = 'showPreviewOnHome' | 'showContentOnHome'

/**
 * Shared implementation behind `buildHomePreviewItems`/`buildHomeContentItems`.
 * Non-`section` articles (`page`, `external_url`) are capped at `pageLimit`
 * stacked items. `section` articles are never capped at the top level — each
 * renders its title plus its own direct (first-level) children that also
 * carry the same flag, capped at `sectionChildrenLimit`. A child only ever
 * appears in the block matching its own flag — a section being flagged does
 * not pull in children that aren't flagged themselves. A flagged article
 * (section or not) whose parent section is also flagged is skipped at the
 * top level (it already renders inside that section's children grid) to
 * avoid showing the same article twice — this applies to a flagged section
 * nested under another flagged section just as much as a flagged page.
 */
function buildHomeFlaggedItems(
  articles: PublicArticleRecord[],
  flag: HomeFlag,
  pageLimit: number,
  sectionChildrenLimit: number,
): HomePreviewItem[] {
  const byPosition = (a: PublicArticleRecord, b: PublicArticleRecord) =>
    (a.position ?? 0) - (b.position ?? 0)

  const flagged = articles.filter((article) => article[flag]).sort(byPosition)
  const flaggedSectionIds = new Set(
    flagged
      .filter((article) => article.type === 'section')
      .map((article) => resolveArticleId(article)),
  )

  const items: HomePreviewItem[] = []
  let pageCount = 0

  for (const article of flagged) {
    const parentId = resolveParentId(article.parent)
    if (parentId && flaggedSectionIds.has(parentId)) {
      continue
    }

    if (article.type === 'section') {
      const sectionId = resolveArticleId(article)
      const children = articles
        .filter((candidate) => resolveParentId(candidate.parent) === sectionId && candidate[flag])
        .sort(byPosition)
        .slice(0, sectionChildrenLimit)

      items.push({ kind: 'section', article, children })
      continue
    }

    if (pageCount >= pageLimit) {
      continue
    }

    pageCount += 1
    items.push({ kind: 'page', article })
  }

  return items
}

/**
 * Builds the home page's `showPreviewOnHome` list, rendered above the `H1`.
 */
export function buildHomePreviewItems(
  articles: PublicArticleRecord[],
  pageLimit: number,
  sectionChildrenLimit: number,
): HomePreviewItem[] {
  return buildHomeFlaggedItems(articles, 'showPreviewOnHome', pageLimit, sectionChildrenLimit)
}

/**
 * Builds the home page's `showContentOnHome` list, rendered below the `H1`
 * — same shape/caps as `buildHomePreviewItems`, independent flag.
 */
export function buildHomeContentItems(
  articles: PublicArticleRecord[],
  pageLimit: number,
  sectionChildrenLimit: number,
): HomePreviewItem[] {
  return buildHomeFlaggedItems(articles, 'showContentOnHome', pageLimit, sectionChildrenLimit)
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

/**
 * Builds `MenuNode`s for the config-driven static links (backend
 * `site_settings`' optional `staticMenuLinks` group) at a given position — always `isExternal: true` (a
 * plain `<a>`, never a React Router `<Link>`) since these are never SPA
 * routes, whether the URL is same-origin (`/sitemap.xml`) or fully external.
 * Callers append these after the CMS-driven `MenuNode[]` for that position.
 */
export function buildStaticMenuNodes(position: StaticMenuPosition): MenuNode[] {
  return getStaticMenuLinks(position).map((link, index) => ({
    id: `static-${position}-${index}`,
    title: link.title,
    href: link.url,
    isExternal: true,
    children: [],
  }))
}

export type SearchMatchField = 'title' | 'preview' | 'content'

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, ' ')
}

/**
 * The backend's `search` filter matches `title`/`preview`/`content` with an
 * OR (case-insensitive substring), but doesn't report which field(s) it
 * matched in. Re-derives that client-side so the UI knows which field to
 * display/highlight the match within — `preview`/`content` are stripped of
 * HTML tags first so markup doesn't produce false matches/misses.
 */
export function findSearchMatchFields(
  article: PublicArticleRecord,
  query: string,
): SearchMatchField[] {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return []
  }

  const fields: SearchMatchField[] = []

  if (article.title && article.title.toLowerCase().includes(needle)) {
    fields.push('title')
  }

  if (article.preview && stripHtml(article.preview).toLowerCase().includes(needle)) {
    fields.push('preview')
  }

  if (article.content && stripHtml(article.content).toLowerCase().includes(needle)) {
    fields.push('content')
  }

  return fields
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Escapes a plain-text string for safe injection into `dangerouslySetInnerHTML`. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Wraps every case-insensitive occurrence of `query` in a `.badge` span,
 * inline, right where it appears in the text — used to show a search match
 * in place instead of a separate "found in" label. Only replaces within text
 * nodes (never inside tags/attributes), so it's safe to run on already-HTML
 * `preview`/`content` field values as well as on `escapeHtml`-escaped plain
 * text (e.g. `title`).
 */
export function highlightSearchMatch(html: string, query: string): string {
  const needle = query.trim()
  if (!needle) {
    return html
  }

  const pattern = new RegExp(escapeRegExp(needle), 'gi')

  return html.replace(/(<[^>]*>)|([^<]+)/g, (_match, tag: string | undefined, text: string | undefined) => {
    if (tag) {
      return tag
    }

    return (text ?? '').replace(pattern, (found) => `<span class="badge text-bg-secondary">${found}</span>`)
  })
}
