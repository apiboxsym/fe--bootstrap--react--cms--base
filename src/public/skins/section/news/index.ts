import { getArticleSkinMeta } from '../../../../shared/config/articleSkins'
import { NewsDetailView } from '../../shared/NewsDetailView'
import { NewsCardView } from '../../shared/NewsCardView'
import type { ArticleSkinModule } from '../../types'

export const skin: ArticleSkinModule = {
  meta: getArticleSkinMeta('section', 'news')!,
  DetailView: NewsDetailView,
  CardView: NewsCardView,
}
