import { getArticleSkinMeta } from '../../../../shared/config/articleSkins'
import { DefaultCardView } from '../../shared/DefaultCardView'
import type { ArticleSkinModule } from '../../types'

// `external_url` articles never have their own detail page (they link
// straight out via `DefaultCardView`'s `PreviewLink`), so this catalog has
// no `DetailView` entry.
export const skin: ArticleSkinModule = {
  meta: getArticleSkinMeta('external_url', 'default')!,
  CardView: DefaultCardView,
}
