import { getArticleSkinMeta } from '../../../../shared/config/articleSkins'
import { NewsCardView } from '../../shared/NewsCardView'
import type { ArticleSkinModule } from '../../types'

// `external_url` articles never have their own detail page, so this catalog
// has no `DetailView` entry — same as `external_url/default`.
export const skin: ArticleSkinModule = {
  meta: getArticleSkinMeta('external_url', 'news')!,
  CardView: NewsCardView,
}
