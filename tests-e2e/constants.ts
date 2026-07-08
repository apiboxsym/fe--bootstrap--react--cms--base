export const PUBLIC_BASE_URL = 'http://localhost:5173'
export const ADMIN_BASE_URL = 'http://localhost:5174'
export const BACKEND_BASE_URL = 'http://127.0.0.1:8000'

/**
 * Slugs of real dev-backend seed articles these tests depend on (created
 * during earlier manual verification, see CHANGELOG.md). Looked up by slug
 * at test time (`helpers/seedData.ts`) rather than hardcoded IDs, since IDs
 * aren't stable across a backend reset — tests skip with a clear message if
 * a seed article is missing instead of failing opaquely.
 */
export const SEED_SLUGS = {
  mainSection: 'main-section',
  newsSection: 'news',
}
