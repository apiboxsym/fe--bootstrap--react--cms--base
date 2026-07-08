import { getArticleSkinMeta } from '../../../../shared/config/articleSkins'
import { DefaultDetailView } from '../../shared/DefaultDetailView'
import { DefaultCardView } from '../../shared/DefaultCardView'
import type { ArticleSkinModule } from '../../types'

export const skin: ArticleSkinModule = {
  meta: getArticleSkinMeta('section', 'default')!,
  DetailView: DefaultDetailView,
  CardView: DefaultCardView,
}
