import sectionDefaultScreenshot from './articleSkins/section/default/screenshot.svg'
import pageDefaultScreenshot from './articleSkins/page/default/screenshot.svg'
import externalUrlDefaultScreenshot from './articleSkins/external_url/default/screenshot.svg'
import sectionNewsScreenshot from './articleSkins/section/news/screenshot.svg'
import pageNewsScreenshot from './articleSkins/page/news/screenshot.svg'
import externalUrlNewsScreenshot from './articleSkins/external_url/news/screenshot.svg'

export type ArticleSkinType = 'section' | 'page' | 'external_url'

export type ArticleSkinMeta = {
  key: string
  label: string
  screenshotUrl: string
}

/**
 * Catalog metadata (key/label/screenshot) for every skin, per article type —
 * lives in `shared` because both `admin` (skin picker) and `public` (skin
 * registry) need it, and `admin`/`public` may only import from `shared`, not
 * from each other. The actual `DetailView`/`CardView` React components stay
 * `public`-only (`src/public/skins/`), since they depend on public-only
 * concepts (routing, `PublicArticleRecord`).
 */
const catalog: Record<ArticleSkinType, ArticleSkinMeta[]> = {
  section: [
    { key: 'default', label: 'Default', screenshotUrl: sectionDefaultScreenshot },
    { key: 'news', label: 'News', screenshotUrl: sectionNewsScreenshot },
  ],
  page: [
    { key: 'default', label: 'Default', screenshotUrl: pageDefaultScreenshot },
    { key: 'news', label: 'News', screenshotUrl: pageNewsScreenshot },
  ],
  external_url: [
    { key: 'default', label: 'Default', screenshotUrl: externalUrlDefaultScreenshot },
    { key: 'news', label: 'News', screenshotUrl: externalUrlNewsScreenshot },
  ],
}

export function listArticleSkins(type: ArticleSkinType): ArticleSkinMeta[] {
  return catalog[type]
}

export function getArticleSkinMeta(type: ArticleSkinType, key: string): ArticleSkinMeta | undefined {
  return catalog[type].find((meta) => meta.key === key)
}
