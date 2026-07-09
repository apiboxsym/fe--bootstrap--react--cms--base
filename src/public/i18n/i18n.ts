import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import { getLang } from '../../shared/config/siteSettings'

/**
 * Public-only i18next instance — kept separate from `admin`'s (own
 * dictionary, own translation keys) per the existing `admin`/`public`
 * boundary convention (same reasoning as the already-duplicated
 * `IconButton`/`LoadingModal`), not a single shared instance.
 *
 * Call once, after `loadSiteSettings()` resolves (see `PublicApp.tsx`), so
 * `getLang()` reflects the real backend value before the router mounts.
 * Infrastructure only — most UI strings aren't migrated to `t()` yet, see
 * `tasks/i18n-infrastructure-spec.md`.
 */
export function initI18n(): Promise<unknown> {
  return i18n.use(initReactI18next).init({
    resources: { en: { translation: en } },
    lng: getLang(),
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  })
}

export default i18n
