2026-07-09 22:59 EEST
## Added `react-i18next` Infrastructure (Both Apps) + `i18n` System Setting

- UI-chrome-only localization — article content (`title`/`preview`/`content`) is not localized; the backend doesn't store per-locale `Article` variants. Infrastructure only in this pass: full migration of the rest of the app's hardcoded strings to translation keys, a language switcher, and additional languages are all explicit follow-ups, not attempted here.
- New system group `i18n: { lang: string }` (10th) in `systemSiteSettingsDefaults.json` (default `"en"`) — resolved through `siteSettingsApi.ts`'s existing `resolveGroupValues` path exactly like the other 9 groups, so a missing/malformed value degrades to the default and is tracked in `missingGroups`/offered in the admin repair-confirm flow, same as `seo`/`general`/etc. `siteSettings.ts` gained `getLang()`.
- Added `i18next`/`react-i18next` as dependencies. Two separate instances — `src/admin/i18n/i18n.ts` and `src/public/i18n/i18n.ts`, each with its own `locales/en.json` and translation keys — kept apart per the existing `admin`/`public` boundary convention (same reasoning as the already-duplicated `IconButton`/`LoadingModal`) rather than one shared instance. Both call `initI18n()` inside the existing `loadSiteSettings().then(...)` bootstrap chain in `AdminApp.tsx`/`PublicApp.tsx` — after site settings resolve (so `getLang()` reflects the real backend value) and before the router mounts.
- Smoke-tested the whole pipeline end-to-end with one string per app rather than a full sweep: `AdminLayout.tsx`'s "Log out" and `PublicSearchForm.tsx`'s "Go" button/search placeholder now go through `useTranslation()`/`t()`.
- Full breakdown in `tasks/i18n-infrastructure-spec.md`.
- Verified `tsc -b`/lint/152 tests (3 new/updated for the 10th group) and both app builds pass. Verified live in a headless browser: both apps still boot with no console errors and render the translated smoke-test strings correctly; confirmed the real backend doesn't have an `i18n` group yet and the admin repair-confirm modal correctly offers to save just that one group.

2026-07-09 14:24 EEST
## Help: Documented The `skins` Site Setting

- Added a `skins` entry alongside `System Settings` under `Site Settings` in `src/admin/features/help/helpContent.json` — explains the separate `title: "skins"` `SiteSetting` record (`{ sectionSlug: { name } }` map) used to auto-assign a new article's skin from its ancestor section slugs, falling back to `default`. Not one of the 8 system groups, so kept as its own sibling entry rather than folded into `System Settings`.
- Verified `tsc -b`/lint/150 tests pass; verified live that the new "skins" accordion item appears under "Site Settings" and expands to show the description text.

2026-07-09 14:17 EEST
## Articles Grid: Removed The Mode/Scope Toolbar Text

- Removed the two remaining value spans next to the results count in `ArticlesPage.tsx`'s toolbar — "cursor pagination via Hydra `view.next`" / "business order by `position asc`" (listing mode) and "root sections" / "children of current section" (scope). The `Results:`/`Mode:`/`Scope:` label prefixes were already dropped in an earlier entry; this removes the values themselves too, leaving only the row count.
- Verified `tsc -b`/lint/150 tests pass.

2026-07-09 14:10 EEST
## Icon Button Sweep: Button Text → Icon + Tooltip, Both Apps

- Added `react-bootstrap-icons` — no icon library existed in the project before. Full breakdown and icon mapping table in `tasks/icon-button-sweep-spec.md`.
- Every `.btn`-styled button/link across both apps now shows an icon with the former visible text moved into `title`/`aria-label` instead — a native browser tooltip. Roughly 50 buttons across 15+ files: `AdminLayout.tsx` (Log out), `DashboardPage.tsx` cards (already links from the previous entry, unaffected here), `ArticlesPage.tsx`/`SiteSettingsPage.tsx` (New/Reset filters/Refresh/Actions/Edit/Delete/Add child/Up/Down/Load next slice), `ArticleEditorPage.tsx`/`SiteSettingEditorPage.tsx` (Choose skin/Cancel/Soft delete/Restore/Save), `LoginPage.tsx` (Sign in), `RichTextEditor.tsx`'s whole toolbar (Undo/Redo/Paragraph/H2/H3/Bold/Italic/Strike/lists/Quote/HR/Clear — already had `title` set, just dropped the visible glyph/letter labels), `MediaCard.tsx` (Delete, Set-as-main star toggle), `JsonEditorEntryList.tsx`/`JsonEditorEntryRow.tsx`/`JsonEditorModal.tsx` (Add field/Delete/Cancel/Save), `ArticlesBulkActionsModal.tsx` (Apply/Delete selected/Close), and the public site's search "Go" button plus both "Load more" buttons (`ContentPage.tsx`/`SearchPage.tsx`).
- Loading-state buttons (Save→Saving, Sign in→Signing in, Refresh, Load more→Loading) swap their icon for a Bootstrap `spinner-border spinner-border-sm` (pure CSS, no JS bundle) while busy, rather than just disabling with a static icon — confirmed decision.
- **Deliberately excluded**: `ConfirmModal.tsx`/`FeedbackModal.tsx` — reused everywhere to confirm destructive actions (delete, etc.) — keep their `Cancel`/`Confirm`/`Close` text buttons; a text label reduces the risk of an accidental click on a destructive confirmation more than an icon would, and this was confirmed explicitly before starting the sweep. Also excluded: already icon-only controls (hamburger toggles, `▸`/`▾` collapse toggles, `btn-close`), `.nav-link` navigation items (Dashboard/Articles/Settings/Help — primary navigation, not actions), and the floating "Add child" type-choice menu (`Section`/`Page`/`External URL` — entity-type names, not verbs, and not `.btn`-styled to begin with).
- New `src/admin/components/IconButton.tsx` (`IconButton` — renders a `<button>`, `loading`/`badge` support; `IconLinkButton` — same tooltip contract for `.btn`-styled `Link`s) and a smaller public-only copy `src/public/components/IconButton.tsx` (no `badge`, admin-only need) — duplicated rather than shared, matching the existing `admin`/`public` boundary convention already established for `LoadingModal.tsx`.
- Verified `tsc -b`/lint/150 tests and both app builds pass (bundle size grew modestly — `react-bootstrap-icons` tree-shakes to only the icons actually imported). Verified live in a headless browser with real screenshots across Dashboard, Articles grid (confirmed the `Actions` button's count badge renders correctly once a row is selected), Article editor (toolbar/gallery/footer), Site Settings grid, and the public site — tooltips return the right text on hover, icons render correctly-sized and centered, no visual regressions.

2026-07-09 13:24 EEST
## Dashboard Cards Are Now Links; Login Always Lands On The Dashboard

- `DashboardPage.tsx`'s `Articles`/`Site Settings` cards are now `Link`s to `/articles`/`/site-settings` instead of inert `<article>`s (new `.admin-metric--link` — inherits text color, subtle lift/shadow on hover/focus so it reads as clickable).
- `LoginPage.tsx` no longer reads `location.state.from` to return the admin to whatever route they were bounced from when their session expired — it always `navigate('/', { replace: true })` after a successful login. `AdminRoute.tsx`'s redirect-to-`/login` no longer sets that now-unused `state` either.
- Verified `tsc -b`/lint/150 tests and both builds pass; verified live in a headless browser (mocked admin session) that clicking each dashboard card navigates to the right grid.

2026-07-09 13:14 EEST
## Fix: Responsive Nav Toggle Button Was Invisible In Both Apps

- Live bug reported right after the previous entry shipped: the hamburger toggle button (`.admin-sidebar__toggle`/`.public-navbar__toggle`) technically existed and worked (click still toggled the nav), but had no visible border or icon — Bootstrap scopes `--bs-navbar-toggler-border-color`/`--bs-navbar-toggler-icon-bg` to a `.navbar` parent class, and neither toggle button is wrapped in one (both are hand-rolled, no Bootstrap JS — see the previous entry). Without that scope, both variables resolved to nothing, leaving an invisible button.
- Fixed by setting both custom properties directly on `.admin-sidebar__toggle`/`.public-navbar__toggle` (light icon/border for the admin sidebar's dark background, dark icon/border for the public navbar's light background) instead of relying on `.navbar`'s cascade.
- Also confirmed live, unrelated to this fix: the public site's navbar brand (site name) is genuinely empty right now because the real backend's `site_settings` record has actually been repaired via the `SystemSettingsRepairPrompt` flow from two entries back — it now has all 8 groups, but with their literal placeholder defaults (`siteName`/`logoUrl`/`homeTitle`: `""`, etc.), not real content. Not a bug — the record needs real values filled in via the Site Settings editor.
- Verified with real screenshots (not just DOM visibility checks, since the bug was specifically about visual perceptibility) at a 480px viewport in both apps: hamburger icon now clearly visible, clicking it correctly reveals the nav links below.

2026-07-09 13:05 EEST
## Admin UI Cleanup, Article Editor Ancestor Links, New Help Section, Responsive Nav

Implements the batch in `tasks/answeres.md`; full breakdown in `tasks/admin-ui-cleanup-and-help-spec.md`.

- **Dashboard**: removed the leftover "This shell now includes the first authenticated CRUD resource..." and "Auth contract is wired to..." text, and the whole "JSON Editor Demo" section (dead-code-cleaned its now-unused `JsonEditorModal`/`useState` wiring — `JsonEditorModal.tsx` itself stays, it's a deliberately generic reusable component per `tasks/json-editor-modal-spec.md`, just no longer demoed here). The 3 generic cards (`Authenticated Shell`/`Articles Ready`/`Workflow Capacity`) are now 2, about `Articles` and `Site Settings`.
- **Articles grid**: dropped the "Articles" eyebrow label; the `h2` itself is now "Articles" (was "Reference CRUD resource"). Toolbar row dropped the `Results:`/`Mode:`/`Scope:` label prefixes (values stay). Fixed "Loaded X of undefined articles" — when the backend's anonymous response omits `totalItems` (a known quirk, same root cause as the search-results bug fixed 2026-07-08), it now renders "Loaded X articles" instead of appending "of undefined".
- **Article editor**: `parentTitleChain: string[]` became `ancestorChain: {id, title}[]`, populated in both create mode (parent lookup, unchanged data source) and a new edit-mode lookup off the loaded article's own `parentChain`. The heading is now real elements instead of one joined string — each ancestor renders as a `Link` to `/articles?parentId=<id>` (previously plain text, not clickable, in both modes), ending in a plain trailing segment: the type label for create mode (unchanged), the article's own title for edit mode (replacing the static "Edit article").
- **Site Settings grid/form**: removed "Each row is one DB record..." and "One DB record per row..." text, plus the uppercase "Site Settings" eyebrow label on the form. Removed the `Status` filter control entirely (the table column is unaffected) — the grid now always shows every record regardless of status.
- **New Help section** (`/help`): read-only, developer-maintained content in `src/admin/features/help/helpContent.json` (nested plain object — a string value is a leaf's body, an object value is a nested sub-section, arbitrary depth) — no admin CRUD/edit UI, confirmed out of scope. `helpContentTypes.ts`'s `buildHelpTree()` (pure, unit-tested) turns it into a `HelpSection[]` tree; `HelpAccordion.tsx` renders it recursively with the same hand-rolled collapse pattern as `JsonEditorEntryRow.tsx` (local `collapsed` state, `▸`/`▾` toggle) rather than Bootstrap's JS-dependent accordion component — this project only loads Bootstrap's CSS, not its JS bundle. Seed content includes a "System Settings" section (one paragraph per group in `systemSiteSettingsDefaults.json`, confirmed granularity: one level per group, not per field) plus a couple of sections about Articles/Site Settings themselves.
- **Admin nav**: `Site Settings` `NavLink` label renamed to `Settings` (route `/site-settings` unchanged — renaming it would've broken the repair-flow navigation added earlier this session); new `Help` link.
- **Responsive nav, both apps**: neither the admin sidebar (`AdminLayout.tsx`) nor the public navbar (`PublicNavbar.tsx`) had any collapse behavior before — confirmed via grep that the project loads Bootstrap's CSS only, no JS bundle (`ConfirmModal.tsx` etc. already reimplement Bootstrap markup by hand for the same reason), so both new toggles are hand-rolled with React state (`useState` + a `show` class) rather than `data-bs-toggle`, using Bootstrap's `navbar-toggler`/`navbar-toggler-icon` classes for the button itself. Both switch at the existing `lg` breakpoint (992px) — the same one the admin sidebar already used for its `col-12`/`col-lg-3` stacking.
- Verified `tsc -b`/lint/150 tests (4 new, `help-content-types.test.ts`) and both app builds pass. Verified live in a headless browser (mocked admin session + `Authorization` header stripped on `/api/**`, same pattern as `tests-e2e/helpers/adminAuth.ts`, against the real backend): every listed text removed/renamed correctly, Status filter gone, Help accordion expands down to the real `seo` group description, article editor showed real clickable `news > cars > Bmw` ancestor links against a genuine 2-level test article, "Loaded 2 articles" with no "of undefined" (the anonymous response genuinely lacks `totalItems`, reproducing the actual reported bug rather than a contrived one), and the responsive toggle correctly hid/showed the nav at a 500px viewport in both apps while staying always-visible with no toggle button at 1400px — no console errors throughout.

2026-07-09 12:05 EEST
## Fix: "Unable to load site settings" When A Real `"site"` Record Has No `data` At All

- Live bug reported right after the previous entry shipped: a real `site_settings` record with `title: "site"` but no `data` field at all (not just individual groups missing inside it) still crashed both apps back to the "Unable to load site settings" blocking screen.
- Root cause: `resolveGroupValues()`/the `staticMenuLinks`/`imagePresets` parsing in `siteSettingsApi.ts` read `record?.data[name]`/`record?.data.staticMenuLinks` — the `?.` only guarded `record` being `undefined`, not `record.data` itself. When `data` is entirely absent, `record.data` is `undefined` and indexing into it throws a plain `TypeError`, uncaught by the `SiteSettingsParseError` handling, which propagated out of `fetchSiteSettings()` same as any other failure.
- Fixed by changing every `record?.data[...]` to `record?.data?.[...]` and marking `SiteSettingRecord.data` optional in the type, so a record with no `data` at all now behaves exactly like "no record at all" (previous entry's fallback) — every group reported missing, all resolved to system defaults, `recordId` still surfaced (the record *does* exist, just empty) so the admin repair prompt `PATCH`es it instead of trying to `POST` a duplicate.
- New regression test in `site-settings-api.test.ts` reproduces the exact shape (`{ '@id': '/x', id: '1', title: 'site' }`, no `data` key) and asserts all 8 groups come back as `missingGroups` with `recordId: '1'`, not a thrown error.
- Verified against the real backend, which was actually in this broken state: public home page now loads fine (previously would have errored); admin's repair confirm modal correctly listed all 8 groups and sent a `PATCH` to the real record's id with the full default payload (write itself was intercepted in verification to avoid touching real data without being asked — see `tasks/system-site-settings-repair-spec.md` for the mocking pattern).
- Verified `tsc -b`/lint/146 tests (1 new) and both app builds pass.

2026-07-09 11:52 EEST
## System `site_settings` Defaults File + Admin Self-Repair Flow

- The 8 required `site_settings` groups (`seo`, `footer`, `urls`, `general`, `menu`, `ui`, `home`, `pagination`) used to hard-block the whole app (`SiteSettingsParseError`) if one was missing, or if there was no `"site"` record at all. Their current default values are now saved as `src/shared/config/systemSiteSettingsDefaults.json`, and both apps degrade gracefully instead of blocking.
- `siteSettingsApi.ts`'s `fetchSiteSettings()` no longer throws for an entirely-missing group or record — it returns `{ data, missingGroups, recordId }`; `data` already has the system default filled in for every missing group, `missingGroups` lists which ones, `recordId` is `undefined` when no `"site"` record exists yet at all. A malformed **individual field inside a group that IS present** is unchanged (still throws — different, rarer problem).
- **`public`**: no code changes needed beyond the above — `siteSettingsCache` already has sensible defaults for missing groups, so every existing `getXxx()` getter just works. Verified live: an empty `site_settings` collection (mocked) loads the home page fine, no crash, no console errors.
- **`admin`**: new `src/admin/components/SystemSettingsRepairPrompt.tsx`, mounted once in `AdminLayout.tsx` so it can offer to fix things regardless of which page loads first. Once the admin has a token (site_settings itself loads anonymously at bootstrap, before login), shows a `ConfirmModal` naming the missing group(s); confirming writes them to the backend — `PATCH` (merge-patch, only the missing groups) if a `"site"` record exists, `POST` a new one if it doesn't (in which case every group is "missing", so the same payload builder reconstructs the full default set) — then navigates to `/site-settings/:id/edit` with the written group names passed as highlight state.
- `JsonEditorInline`/`JsonEditorEntryList`/`JsonEditorEntryRow` gained an optional `highlightKeys`/`isHighlighted` — applied only at the outermost call (never recursively into nested objects/arrays), rendering a `New` badge + highlighted background/border (`.admin-json-editor-row--highlight`, `admin.css`) on matching top-level keys. `SiteSettingEditorPage.tsx` reads `location.state.highlightGroups`, shows an info banner listing them, and passes them through as `highlightKeys`.
- `siteSettings.ts` gained `getMissingSystemGroups()`/`getSiteSettingsRecordId()`/`markSystemGroupsRepaired(recordId)` — the last one doesn't need to touch `siteSettingsCache` at all, since a repair write always sends the exact same default values already cached as the fallback; it just clears `missingGroups` and records the (possibly new) id.
- Full breakdown in `tasks/system-site-settings-repair-spec.md`.
- Verified `tsc -b`/lint/145 tests (8 new — rewrote `site-settings-api.test.ts`'s old throwing-behavior tests for the new fallback behavior, plus a new `site-settings-repair.test.ts`) and both app builds pass. Verified live in a headless browser with mocked network responses (`page.route`, same pattern as `tests-e2e/helpers/adminAuth.ts`): simulated a real record missing `seo` — confirm modal appeared naming it, confirming sent the exact expected merge-patch body (`{"data":{"seo":{"metaTitle":"","metaDescription":""}}}`), landed on the editor with the info banner and a highlighted `seo` row (`New` badge), no console errors throughout.

2026-07-09 11:18 EEST
## Migrated `staticMenuLinks`/`imagePresets` To Backend `site_settings`, Deleted `settings.json`

- The last two fields left in the local `settings.json` (kept there during the earlier site-settings-to-DB migration because the backend had no equivalent — see the `2026-07-08` entry) now come from the backend's `site_settings` record: `staticMenuLinks` and `imagePresets`.
- Unlike the other 8 `site_settings` groups (which throw and block the whole app on a missing/malformed value), these two are **optional** in `siteSettingsApi.ts` — new `parseStaticMenuLinks`/`parseImagePresets` read straight off `record?.data.staticMenuLinks`/`.imagePresets`, dropping invalid entries defensively instead of throwing, and defaulting to `[]`/`{}` when the key is absent entirely (both have a sensible empty meaning, unlike the required groups).
- `siteSettings.ts` gained `getStaticMenuLinks(position)`/`getImagePresets(resource)` (same signatures as the deleted `settings.ts` versions) plus `staticMenuLinks: []`/`imagePresets: {}` in `defaultSiteSettings`.
- **Behavior change in `mediaProcessing.ts`**: `getImagePresets('article')` returning `[]` used to mean `processFile()` produced zero image variants (nothing uploaded, silently). Since an empty result is now the expected steady state until someone configures this group on the backend (not just an edge case), `processFile()` gained an explicit no-presets branch: it returns one `original` variant using the source file's own dimensions/blob/mime type unresized, instead of running it through `renderSquareVariant` at all — "no proportional downscaling, use the original size", per the request.
- Deleted `src/shared/config/settings.ts` and `settings.json` entirely — nothing reads local config anymore. Updated the two remaining import sites (`publicMenuHelpers.ts`, `ArticleEditorPage.tsx`) to `siteSettings.ts`/`siteSettingsApi.ts`. `tests/public-menu-helpers.test.ts`'s `buildStaticMenuNodes` test now mutates `siteSettingsCache.staticMenuLinks` directly (same save/restore pattern already used there for `siteSettingsCache.urls`) instead of the deleted JSON import.
- Full breakdown in `tasks/site-settings-static-links-image-presets-migration-spec.md`.
- Verified `tsc -b`/lint/142 tests (5 new in `site-settings-api.test.ts`, covering both the backend-provides-them and malformed/absent cases) and both app builds pass. Verified live in a headless browser: public home page and `/sitemap.html` still load correctly with no console errors (footer shows no static links since the backend doesn't have that group yet — expected); admin login page loads past the settings-gated spinner with no console errors.

2026-07-09 11:03 EEST
## Removed The Footer `Sitemap` → `/sitemap.html` Link

- `settings.json`'s `staticMenuLinks` `footer` group is back to just the `Email` entry — the `Sitemap` link added in the previous entry is removed per a follow-up request. `/sitemap.html` (the page itself) is unchanged and still works, just reachable only by direct URL now, not linked from any menu.
- Verified 140 tests and the public build pass.

2026-07-09 11:02 EEST
## Removed The Top-Menu `Sitemap` → `/sitemap.xml` Link

- `settings.json`'s `staticMenuLinks` `top_menu` group emptied out (`items: []`) — that link pointed at `/sitemap.xml`, which still doesn't exist (see the previous entry's deferred server question). The footer's `Sitemap` → `/sitemap.html` link (added in the previous entry) was unaffected at the time — see the entry above, it was since removed too.

2026-07-09 10:51 EEST
## Public Sitemap Page: `/sitemap.html`

- New human-facing sitemap route on the public site, backed by the backend's unpaginated `GET /api/sitemap_entries` (verified live: `loc` now comes back as an absolute URL — the backend stamps its own configured frontend domain in — and `generatedAt` is now present per row, matching the same timestamp across one `app:generate-sitemap` run).
- New `src/public/features/sitemap/`: `publicSitemapApi.ts` (`PublicSitemapEntry` type + `createPublicSitemapApi().getSitemapEntries()`, mirroring the `buildApiBaseUrl()` pattern already duplicated across the other public feature API files) and `publicSitemapHelpers.ts` (pure, unit-tested — `findGeneratedAt`, `formatGeneratedAt`, `sitemapIndentPx`).
- New `SitemapPage.tsx`, routed at `sitemap.html` in `PublicRouter.tsx` (ahead of the catch-all `ContentPage` route): shows "Last generated: ..." above a flat `<a>` list, each row left-padded by `sitemapIndentPx(entry.lvl)` so it reads as a tree; plain `<a href>` (not `<Link>`) since `loc` is now absolute. Empty collection renders a "not generated yet" message instead of an empty list.
- `settings.json`'s `staticMenuLinks` `footer` group gained a `Sitemap` → `/sitemap.html` entry (reuses the existing static-link mechanism from the `2026-07-08` entry below instead of hardcoding a footer change).
- Full spec in `tasks/public-sitemap-html-spec.md`. `/sitemap.xml` (the raw-XML route Google needs) is deliberately out of scope — the project has no server process at all right now (pure Vite SPA/static build) and a crawler-facing route needs one; tracked as a new open question in `TODO.md` (dedicated small Node process for just that route vs. migrating all of `public` to React Router framework mode/SSR per `tasks/answeres.md` — backend now resolving its own domain into `loc` removes the "must read request `Host`" argument for the full-SSR option, but the choice is still open).
- Verified `tsc -b`/lint/140 tests (5 new) and the public build pass; verified live in a headless browser against the real backend (3-level test hierarchy): generation date rendered, indentation matched `lvl` (0/20/40px), footer link present, no console errors.

2026-07-08 23:40 EEST
## Introduced Playwright: Full Write-Path E2E Track (`tests-e2e-full/`)

- New second Playwright track alongside the existing dev-pointed smoke suite (kept as-is — see `tasks/answeres.md` for the backend's rationale for two tracks over a full migration). Targets an isolated backend: the sibling repo's `APP_ENV=test` (`apiboxsym_test` DB, never `dev`) started directly by `playwright.full.config.ts`'s `webServer` on port 8001, plus `public`/`admin` dev servers on 5175/5176 pointed at it via `VITE_BACKEND_PORT`.
- `tests-e2e-full/globalSetup.ts` drops/recreates/migrates `apiboxsym_test` from scratch every run, then sanity-checks the migration-seeded `site_settings` (`title: "site"`) record both apps block on at bootstrap — the migrations already insert it, so `globalSetup` doesn't (a second `POST` 422s on the entity's unique `title`). Deliberately does not pre-seed articles; each spec creates its own hierarchy.
- Found and fixed a real backend-environment bug while making the very first real login work: PHP's built-in server (`php -S`) does not expose the shell's `APP_ENV` env var in `$_SERVER`/`$_ENV` per request (only `getenv()` sees it), so Symfony's Dotenv silently fell back to `.env`'s default `APP_ENV=dev`, loading `.env.local` (dev secrets) instead of `.env.test` — `admin@example.com`/`admin` failed to authenticate as a result. Fixed by adding `-d variables_order=EGPCS` to the backend's `webServer` command in `playwright.full.config.ts`.
- No Alice fixtures anywhere in this track — all seeding (global and per-spec) goes through the real, authenticated API, so `ArticleStateProcessor`/`ArticleHierarchyRecalculator` run normally and `parentChain`/`level`/`isRoot` are always correctly computed. This was the one open gap identified in the backend's original test-environment recommendations doc, and it's fully resolved by this approach — no backend changes were needed.
- `tests-e2e-full/helpers/adminLogin.ts` does a real `POST /admin/login` (test-env creds) per file rather than sharing one token for the whole run, since the JWT has no `token_ttl` override (Lexik's ~1hr default).
- Two spec files: `admin-article-write.spec.ts` (real section creation round-trip through the UI) and `admin-skin-autoassign-write.spec.ts` (the motivating case — skin auto-assign against a real, API-persisted `parentChain`, both the matching and fallback-to-default paths).
- New `npm run test:e2e:full` / `:ui` / `:headed` scripts. Documented in `README.md` and `CLAUDE.md` alongside the existing E2E section.

2026-07-08 22:17 EEST
## README: Documented Test Commands

- `README.md`'s `Commands` list was missing `npm test` entirely. Added it, plus a new `## Testing` section covering both layers: unit tests (`tests/`, plain Node, pure logic only) and the new Playwright E2E suite (`tests-e2e/`) — commands, the requirement that the backend must already be running, the one-time `npx playwright install chromium`, and the admin-login-bypass/seed-lookup-by-slug caveats.

2026-07-08 22:11 EEST
## Introduced Playwright: Real-Browser E2E Smoke Test Suite

- Added `@playwright/test` as a devDependency (chromium browser binary installed, already had cached system deps from ad-hoc use earlier this session — no `sudo`/`--with-deps` needed). New `npm run test:e2e` (headless), `test:e2e:ui` (interactive time-travel UI), `test:e2e:headed` (visible browser window) — the latter two are meant to be run by the user locally, since headed browsers aren't observable from this session's sandboxed shell.
- `playwright.config.ts`: `webServer` starts both `dev:public` (5173) and `dev:admin` (5174), `reuseExistingServer: true` so an already-running dev server (e.g. from manual QA) is left alone rather than conflicting. The backend (`http://127.0.0.1:8000`) is **not** started by Playwright — tests read real data from it, so it must already be running.
- `tests-e2e/helpers/adminAuth.ts` (`mockAdminAuth`) formalizes the admin-login-bypass pattern used ad-hoc throughout this session's manual verification (fake `GET /admin/me` + stripped `Authorization` header on `/api/**` so anonymous-readable backend reads succeed for real; writes need a per-test `page.route` mock). `tests-e2e/helpers/seedData.ts` (`findArticleBySlug`) resolves real backend article IDs by slug at test time instead of hardcoding UUIDs, since IDs aren't stable across a backend reset — dependent tests `test.skip()` with a clear message if the seed article is missing.
- 6 spec files / 13 tests: `public-home`, `public-search`, `admin-articles-grid` (no `Position` column, status names, `Published` range filter, bulk Actions modal + Bootstrap confirm), `admin-json-editor` (expand/edit/save round trip, delete confirm), `admin-site-settings` (protected `site` record), `admin-article-skin-autoassign` (matching vs. non-matching ancestor).
- Fixed one real flaky-test bug found during setup: `page.waitForLoadState('networkidle')` right after triggering a debounced filter refetch can resolve before React's state update even starts the request — swapped for `page.waitForResponse(...)` matching the specific query param, which is deterministic. Documented this gotcha in `CLAUDE.md`.
- Verified: all 13 tests pass, twice in a row (checked for flakiness), existing 135 unit tests and lint unaffected. `CLAUDE.md` updated with an "E2E tests" section explaining the setup and gotchas for future sessions.

2026-07-08 21:50 EEST
## Login Page: Removed The Backend Auth Contract Helper Text

- Removed the "Admin authentication uses the backend security routes outside `/api`. The current contract is `POST /admin/login` and `GET /admin/me`." paragraph from `LoginPage.tsx`.
- Verified `tsc -b`, lint, all 135 tests, and the admin build pass.

2026-07-08 21:47 EEST
## Articles Grid: Bulk Actions Modal + Bootstrap Confirm Dialogs Everywhere (No More `window.confirm`)

- **New `src/admin/components/ConfirmModal.tsx`** — generic reusable Bootstrap-native confirm dialog (reuses the already-styled `.admin-feedback-modal` shell/color variants rather than new CSS). Replaces every `window.confirm()` call in the admin app:
  - `ArticlesPage.tsx` — both single-row and bulk article delete.
  - `SiteSettingsPage.tsx` — both single-row and bulk site-setting delete.
  - `JsonEditorEntryRow.tsx` — the per-field/array-item delete confirm (affects both `JsonEditorModal` and the inline `JsonEditorInline` editor, since both share this row component).
- **New `src/admin/components/ArticlesBulkActionsModal.tsx`** — the grid toolbar's inline status `<select>`+`Apply`+`Delete selected` trio (crammed into the table header) is now a single `Actions (N)` button that opens a modal containing both: a "Change status to" control and a "Delete selected" button. Clicking "Delete selected" inside it closes the Actions modal and opens the new `ConfirmModal`; confirming runs the same soft-delete logic as before. `Refresh` stays as its own toolbar button (not a "selected rows" action).
- Verified `tsc -b`, lint, all 135 tests, and the admin build pass. Verified live in a headless browser with a `page.on('dialog')` trap that fails the check if any native dialog ever fires: opened the Actions modal (2 rows selected), triggered delete → Bootstrap confirm modal appeared (red header, correct message) → Cancel left rows untouched → re-triggered and confirmed → correct soft-delete `PATCH` sent. No native dialog fired at any point. Also verified the JSON editor's field-delete confirm shows the same Bootstrap modal instead of a native dialog.

2026-07-08 21:24 EEST
## Articles Grid: Published Date-Range Filter, Status Names, Bulk Status Change, Drop `Position` Column

- **`Published` date-range filter** — new `Published from`/`Published to` `<input type="date">` fields, sent as `publishedAt[after]`/`publishedAt[before]` (the backend added this filter — see the now-resolved `tasks/backend-recommendations-articles-published-filter.md`). `articlesApiHelpers.ts` gained `toInclusiveEndOfDay` — a bare `YYYY-MM-DD` "to" date is bumped to `T23:59:59` before becoming a query param, since the backend's `[before]` is an exclusive/instant comparison and a bare date means midnight (confirmed live — without the bump, picking "July 8" as the end date would exclude everything published during July 8th itself).
- **`Status` shown as its name**, not the raw integer — same `statusLabels` map pattern already used on `SiteSettingsPage.tsx`, applied to the `Status` grid column.
- **`Position` table column removed** — the `Position order` listing-mode toggle and the per-row `Up`/`Down` move buttons are unchanged, only the raw numeric column in the table is gone. Table `colSpan`s (empty-state and loading rows) adjusted from 8 to 7 accordingly.
- **Bulk status change** — a `New`/`Active`/`In review` `<select>` (no `Deleted`, matching `ArticleEditorPage.tsx`'s own Status field — deletion stays a dedicated action) + `Apply` button next to `Delete selected`, enabled only when rows are selected. Sends one `PATCH { status }` per selected row (no recursion into section children, no confirm dialog — unlike delete, a plain status change is non-destructive and trivially reversible), then shows a success notice and reloads the grid. `articleStatusOptions` (previously local to `ArticleEditorPage.tsx`) moved to `articleFormTypes.ts` so both pages import the same 3-option list instead of duplicating it.
- Added tests for `toInclusiveEndOfDay` and `buildArticleCollectionPath`'s new `publishedAfter`/`publishedBefore` handling (4 new tests in `tests/article-api-helpers.test.ts`).
- Verified `tsc -b`, lint, all 135 tests, and the admin build pass. Verified live against the real backend: grid header no longer shows `Position`; `Status` cells show names; filtering `Published from = 2026-07-08` correctly narrowed 7 real articles down to exactly the 3 published that day; selecting 2 rows and applying `In review` sent 2 correctly-targeted `PATCH { status: 3 }` requests. No console errors.

2026-07-08 20:03 EEST
## Article Editor: Removed The "Article Editor" Eyebrow Label

- Removed the small uppercase "Article Editor" label above the create/edit heading in `ArticleEditorPage.tsx`.
- Verified `tsc -b`, lint, all 131 tests, and the admin build pass.

2026-07-08 20:02 EEST
## Article Editor: Removed Another Stale Helper Text Line

- Removed the "Parent must reference an article of type `section`." helper line shown under the parent field whenever a parent was set. The sibling "Root-level records should use type `section`." line (shown when there's no parent) is unchanged.
- Verified `tsc -b`, lint, all 131 tests, and the admin build pass.

2026-07-08 20:00 EEST
## Article Editor: Breadcrumb-Style Create Heading, Removed Stale Helper Text

- Removed the "Hidden parent field stores UUID. Leave `slug` empty when backend generation is desired." paragraph from `ArticleEditorPage.tsx`'s header — no longer shown for either create or edit.
- The **create**-mode heading is now `Create <ancestor> > <ancestor> > <Type>` instead of a static "Create article" — e.g. `Create news > cars > Page` when creating a page under "cars" (itself under "news"), `Create news > Page` for a direct child, or just `Create Section` for a root-level section with no parent at all. Reuses the parent record already fetched for the skin auto-assign feature (no extra request) — its own `parentChain` titles plus its own title become the ancestor list; `<Type>` is a capitalized label (`Page`/`Section`/`External URL`) for the type being created. Edit mode keeps the plain "Edit article" heading, unchanged.
- Verified `tsc -b`, lint, all 131 tests, and the admin build pass. Verified live against the real backend: root section → "Create Section"; page under "news" → "Create news > Page"; page under "cars" (grandchild of "news") → "Create news > cars > Page"; the removed helper text is gone in all cases. No console errors.

2026-07-08 19:51 EEST
## Fix: Skin Auto-Assign Read The Wrong `site_settings` Record

- The skins config actually lives in its **own dedicated `SiteSetting` record** (`title: "skins"`, whole `data` = `{ [sectionSlug]: { name } }`), not nested under a `skins` key inside the `site` record's `data` as the previous pass assumed — confirmed live (`GET /api/site_settings?title=skins` already had real data: `{"news": {"name": "news"}}`, while `site`'s own `data` never had a `skins` key at all). This is why auto-assign always fell back to "Default" for everyone.
- `articleSkinAutoAssign.ts`: renamed `extractSkinsConfig(data.skins)` → `parseSkinsConfig(data)` (the whole record `data` *is* the config now, no nested key to dig out); added `SKINS_SITE_SETTING_TITLE`/`isSkinsSiteSetting` alongside the existing `DEFAULT_AUTO_ASSIGNED_SKIN`.
- `ArticleEditorPage.tsx`'s create-mode effect now looks up the `site_settings` collection member with `title === "skins"` instead of `"site"`.
- Updated unit tests accordingly (still 10 in this file, `parseSkinsConfig` replacing the `extractSkinsConfig` cases).
- Verified `tsc -b`, lint, all 131 tests, and the admin build pass. Verified live against the real backend **with no interception/mocking at all** (unlike the previous pass, which had to fake the config since it wasn't actually persisted): creating a page under the real "news" section resolves to the "News" skin; under "Main section" it correctly falls back to "Default". No console errors.

2026-07-08 19:27 EEST
## Auto-Assign An Article's Skin From Its Section Ancestry (`site_settings.data.skins`)

- When opening the **create** form for a new article with a parent, the `Skin` field now pre-resolves automatically instead of defaulting to blank/"Default" every time: it reads the `skins` key from the `site` `SiteSetting` record's `data` (e.g. `{"news": {"name": "news"}}`), walks that config's own top-level keys in order, and checks whether any entry in the article's effective ancestor chain has a matching `slug`. First match wins and its `name` becomes the pre-selected skin; if nothing matches (or the `skins` config itself is missing), it falls back to `"default"` explicitly rather than leaving the field unresolved.
- New `src/admin/features/articles/articleSkinAutoAssign.ts` (pure, fully unit-tested — 10 new tests): `resolveAutoAssignedSkin` (the matching algorithm), `buildEffectiveParentChain` (a new article has no `parentChain` of its own yet — this is the parent's own chain plus the parent itself, matching the real shape confirmed live via `GET /api/articles/{id}`), `extractSkinsConfig` (defensive read of `data.skins`).
- Wired into `ArticleEditorPage.tsx`'s create-mode load effect: when a `parentId` is present, fetches the parent article (for its `slug`/`parentChain`) and the `site` setting record (for `data.skins`) in parallel, then resolves and pre-fills `formState.skin` before the form is usable. A root-level create (no parent) skips the network entirely and resolves to `"default"` synchronously. Any fetch failure falls back to `"default"` silently — this is a convenience default, not a required load, so it doesn't block the form with an error banner.
- Verified `tsc -b`, lint, all 131 tests, and the admin build pass. Verified live in a headless browser against the real backend (`site_settings.data.skins` injected via response interception, since it isn't saved on the live record yet): creating a page under the real "news" section (slug `news`) pre-selects the "News" skin; creating under "Main section" (slug `main-section`, no match) and creating a root section (no parent at all) both correctly fall back to "Default". No console errors.

2026-07-08 18:51 EEST
## Site Setting Editor: Editable Title, Hidden Status, Inline JSON Editor

- **`title` is now always editable**, including for the protected `site` record — removed the `disabled` lock added in the previous pass. The warning banner text was updated accordingly (no longer claims the title "cannot be renamed here"; now just warns that renaming it away from `site` breaks the live lookup).
- **`Status` is no longer a visible field** — replaced the dropdown with a plain `<input type="hidden" value={formState.status} readOnly />` (matches `ArticleEditorPage.tsx`'s `parent` field pattern). `toSiteSettingUpsertPayload` now always sends `status: 2` (Active) unless the form's current status is `4` (Deleted) — a routine save can no longer leave a record in `New`/`In review`, and can't accidentally resurrect a soft-deleted one either, since `Deleted` only round-trips through it. The `Soft delete`/`Restore` buttons are the only things that still set status directly.
- **`data` is now edited inline in the form**, not behind a "Edit data (JSON)…" modal button. New `src/admin/components/jsonEditor/JsonEditorInline.tsx` shares the same engine as `JsonEditorModal` (`jsonEditorDraft.ts`, `JsonEditorEntryList`) but has no local Save/Cancel of its own — every edit calls `onChange` live, since the host form's own Save/Cancel already covers staging/discarding. `JsonEditorModal` itself is unchanged and still used elsewhere (e.g. the Dashboard demo) — both are now exported from `src/admin/components/jsonEditor/index.ts`. The editor page gates its own Save button on a new `onValidityChange` callback (mirrors the modal's internal `validateDraft` gate) so an invalid in-progress edit (duplicate/empty key, bad number) blocks the whole-form submit.
- Fixed a bug caught during live verification: `JsonEditorInline`'s first draft called `onChange`/`onValidityChange` from inside a `setDraft(current => ...)` updater, which triggered React's "Cannot update a component while rendering a different component" warning. Fixed by computing the next draft first and calling `setDraft`/`onChange`/`onValidityChange` as separate top-level calls instead.
- Updated/added unit tests in `tests/site-setting-form-types.test.ts` for the new status-normalization rule (`toSiteSettingUpsertPayload always sends Active (2) unless the form status is Deleted (4)`).
- Verified `tsc -b`, lint, all 121 tests, and the admin build pass. Verified live in a headless browser against the real backend's `site` record: title is editable, no status dropdown/modal button present, the JSON tree renders inline with 8 top-level groups, editing a nested value and saving sent a `PATCH` with `status: 2` even though the record's real stored status was `1` (New); the Dashboard's modal-based demo still opens correctly. No console errors after the updater fix.

2026-07-08 18:35 EEST
## Admin CRUD Grid For `SiteSetting`

- Second admin CRUD resource (after `articles`), per `tasks/site-settings-grid-spec.md`. Unlike `articles`, the backend disables pagination for this resource (`paginationEnabled: false`) — the grid fetches the full collection once and filters `title`/`status` client-side, no cursor/"load more" machinery.
- `src/admin/features/siteSettings/siteSettingsApi.ts`: `getCollection`/`getOne`/`create`/`update`/`remove` — `remove` is a real hard `DELETE` (the backend doesn't soft-delete this resource, unlike `Article`, which has no `DELETE` operation at all).
- `src/admin/features/siteSettings/siteSettingFormTypes.ts`: form state + `toSiteSettingUpsertPayload`/`validateSiteSettingFormState` (title required), `buildSoftDeleteFormState`/`buildRestoreFormState` (mirrors `ArticleEditorPage.tsx`'s pattern — sets `status`/`deletedAt` via `PATCH`, a UI-only convention since the backend doc doesn't document `status` for this resource), `isProtectedSiteSetting`, `normalizeSiteSettingData`/`summarizeData`. Fully unit-tested (12 new tests).
- `SiteSettingsPage.tsx` (grid) and `SiteSettingEditorPage.tsx` (create/edit) — `data` is edited through the existing generic `JsonEditorModal` rather than a raw textarea, with a compact "Object (N keys)"/"Array (N items)" summary shown collapsed.
- **`title="site"` protection** (the record `src/shared/config/siteSettingsApi.ts` looks up by exact title at every app's bootstrap): its grid row's selection checkbox and delete button are disabled (excluded from bulk delete even if the "select all" checkbox is used); its edit form makes the `title` field read-only and shows a warning banner, since renaming it away from `"site"` would break the live site exactly like deleting it would.
- Routes follow `ADMIN_CRUD_STANDARD.md`'s literal shape (`/site-settings`, `/site-settings/create`, `/site-settings/:id`, `/site-settings/:id/edit`) rather than copying `articles`' pre-standard shape (`/articles/new`, no separate `/edit`). Added a "Site Settings" sidebar nav link.
- Verified `tsc -b`, lint, all 120 tests, and the admin build pass. Verified live in a headless browser: the grid loads the real `site` record from the live backend with its row correctly locked down; a full create → edit → soft delete → restore → hard delete round trip (write calls mocked, since no real admin JWT was available in this environment) sent exactly the expected request body at each step and the grid/form reflected each state change correctly; editing the real `site` record shows the read-only title and warning banner. No console errors.

2026-07-08 18:20 EEST
## Hotfix: Site Was Down — `site_settings` Response Shape Changed (DB Migration)

- **Live regression, both apps**: backend moved settings storage from `config/site_settings.yaml` to a DB-backed `SiteSetting` CRUD entity (`tasks/frontend-recommendations-site-settings.md`, updated). The response envelope changed shape — one record (`{ title: "site", data: { seo: {...}, footer: {...}, ... } }`) instead of one member per group (`{ name: "seo", values: {...} }`, one per `names[]` query param). `siteSettingsApi.ts`'s parsing still expected the old shape, so `fetchSiteSettings()` threw on the very first group lookup on every app boot — both `public` and `admin` were stuck on the blocking "Unable to load site settings" error screen (confirmed live before the fix, at `http://localhost:5173/`).
- Fixed `siteSettingsApi.ts`: requests `GET /api/site_settings?title=site` (the documented recommendation — one record has everything, no more need for 8 `names[]` params) and reads each group from `record.data.<group>` instead of searching `member` by `name`.
- Incidental fix: `getAppEnv()` (`env.ts`) now guards against `import.meta.env` being `undefined` (only ever true outside Vite, e.g. plain Node test runs) — needed to unit-test `fetchSiteSettings()` at all; behaviorally identical under Vite.
- Added `tests/site-settings-api.test.ts` (5 new tests): happy-path parse of the new shape, `verticalMenuType: "tree"` → `"all"` normalization still holds, request uses `?title=site` not `names[]=`, and error cases (no `"site"` record, a group missing from `data`).
- Verified `tsc -b`, lint, all 108 tests, and both builds pass. Verified live: public home page renders again (real content, no error screen); admin dashboard loads again.

2026-07-08 17:31 EEST
## JSON Editor: Confirm Before Deleting A Field

- Added a `window.confirm(...)` guard to `JsonEditorEntryRow.tsx`'s delete button, matching the existing confirm pattern already used for article deletion in `ArticlesPage.tsx`. Message names the field (`Delete field "x"?` / `Delete item [n]?`) and, when the entry is a non-empty object/array, warns that its nested fields go too (`... This will also remove its nested fields.`).
- Verified `tsc -b`, lint, all 103 tests pass. Verified live in a headless browser: dismissing the confirm leaves the field in place, accepting removes it; the nested-content warning appears only for a container that actually has entries.

2026-07-08 17:17 EEST
## Generic Reusable JSON Editor Modal (Admin)

- New `src/admin/components/jsonEditor/`: a structured-form editor for an arbitrary JSON object/array value, per `tasks/json-editor-modal-spec.md`. Object property name = editable key text input; array items show a read-only positional index. Nested objects/arrays render as collapsible sub-forms (chevron toggle, collapsed by default for data loaded from existing JSON; newly-created containers start expanded). Every field has a delete button; a single "+ Add field" control per container adds a new entry with its own key input (object containers only) and an explicit type `<select>` (String/Number/Boolean/Object/Array) — no guessing a type from typed text. `null` is a dedicated checkbox, independent of type, that disables (without discarding) the type/value input while checked.
- `jsonEditorDraft.ts` holds the pure logic — `fromJson`/`toJson` conversion at the modal's open/Save boundary, `validateDraft` (blocks Save on an empty/duplicate object key or an unparsable `Number`-typed value), and id-targeted tree mutators (`updateEntryById`/`removeEntryById`/`addEntryToContainer`/`toggleCollapsed`) operating on a stable-id draft tree rather than mutating a raw JS object — needed so renaming a key or editing text doesn't fight React reconciliation/insertion-order the way mutating a plain object's keys would. Fully unit-tested (13 new tests) independently of the React layer.
- `JsonEditorModal.tsx` holds a local draft copy — nothing commits back until "Save" (`onSave(nextValue)`); "Cancel"/close discards all edits, same pattern as `SkinPickerModal`/`FeedbackModal`.
- Not wired into any real field yet (per the spec's confirmed scope) — added a temporary "JSON Editor Demo" section to `DashboardPage.tsx` (button + read-only output) purely so the component could be verified live; flagged in-code for removal once a real integration lands.
- Verified `tsc -b`, lint, all 103 tests (90 existing + 13 new), and the admin build pass. Verified live in a headless browser: expand/collapse nested object and array, edit a string, toggle a boolean, mark a field `null`, add a new top-level field, Save — the demo's output JSON matched exactly, no console errors.

2026-07-08 15:07 EEST
## Fix: Flagged Section Nested Under Another Flagged Section Showed Twice On Home

- Real bug (not skin-related, but surfaced by testing the new skins with a "news" section containing a "cars" child section): `buildHomeFlaggedItems` (`publicMenuHelpers.ts`) only skipped a flagged **non-section** article at the top level when its own parent section was also flagged — the same check was never applied to a flagged **section**. A flagged section nested under another flagged section (e.g. `news` → `cars`, both `showPreviewOnHome=true`) therefore rendered twice: once correctly nested inside `news`'s children grid, and once again as its own standalone top-level section header above everything else on the home page.
- Fixed by moving the "skip if parent is a flagged section" check before the section/page branch, so it applies uniformly regardless of the flagged article's own type.
- Added `tests/public-menu-helpers.test.ts`: `buildHomePreviewItems skips a flagged section at the top level when its own parent section is also flagged`, covering the exact `news`/`cars`/`bmw` three-level shape that surfaced the bug.
- Verified `tsc -b`, lint, all 90 tests, and live in a headless browser against the real backend data (`news` → `cars` → `bmw`): "cars" now appears exactly once, correctly nested under "news".

2026-07-08 13:56 EEST
## News Skin: Hide The Whole Card When `preview` Or `content` Is Missing

- Extended the previous date-gating rule: for the `news` skin, if either `preview` or `content` is empty, the entire `public-card` block is now omitted, not just the date. `NewsDetailView`'s body card (date/title/preview/content) and `NewsCardView`'s whole card (image/date/title/text/"more...") both return nothing in that case — a `news`-skinned article with incomplete content simply doesn't appear in listings (home preview, section children, search results) rather than showing a partial/broken-looking card.
- `NewsDetailView`'s image column is unaffected — it still renders even when the body card is hidden, matching the request's specific scope ("не выводить div public-card", not the image).
- Verified `tsc -b`, lint, all 89 tests, and both builds pass. Verified live in a headless browser across all four `preview`/`content` combinations, on both surfaces (the article's own detail page and its card rendering as a section child) — the card/block renders only when both fields are present, matching the request exactly.

2026-07-08 13:47 EEST
## News Skin: Only Show The Date When Both `preview` And `content` Are Filled In

- Refined the `news` skin (`NewsCardView.tsx`/`NewsDetailView.tsx`): the `publishedAt` date now only renders when the article's `preview` **and** `content` fields are both non-empty — an article missing either one shows no date at all, rather than a date next to a half-empty body.
- `NewsDetailView`'s `hasBody` gate reverted to the same formula as `DefaultDetailView` (`showTitle || showPreview || Boolean(article.content)`) since the date-presence special case is no longer needed — the date can now only appear when `article.content` is already truthy, which already satisfies `hasBody`.
- Verified `tsc -b`, lint, all 89 tests, and both builds pass. Verified live in a headless browser across all four combinations of `preview`/`content` being empty vs. filled — the date shows only when both are present, matching the request exactly.

2026-07-08 12:35 EEST
## New "News" Article Skin — Adds A `publishedAt` Date Before The Title

- Added a second skin, `news`, to every catalog (`page`, `section`, `external_url`, per the confirmed scope) — same layout as `default`, plus the article's `publishedAt` date rendered right before the title, everywhere the article is displayed (its own detail page, cards).
- `src/public/skins/shared/formatPublishedDate.ts`: formats `publishedAt` via `Intl.DateTimeFormat` (`"March 15, 2026"` style), returns `undefined` for a missing/unparsable date so callers can omit the date line entirely rather than rendering something broken.
- `src/public/skins/shared/NewsCardView.tsx`/`NewsDetailView.tsx`: same markup as `Default*View`, with a `.public-news__date` line (small, uppercase, muted) inserted before the title. In `NewsDetailView`, the date shows whenever available even when `showTitle` is false (e.g. on the article's own `ContentPage`, where the title itself is the shared page `<h1>` rather than rendered inside the card) — the date is the whole point of the skin, so it shouldn't disappear just because there's no title element in that context.
- Catalog metadata (`src/shared/config/articleSkins.ts`) and `src/public/skins/registry.ts` both gained a `news` entry per type, alongside `default`.
- Verified `tsc -b`, lint, and all 89 tests pass; both builds succeed. Verified live in a headless browser: the admin picker's "News" card selects and round-trips `skin: {"name":"news"}` through the save payload; with a mocked article carrying `skin.name = "news"` and a `publishedAt`, both the article's own detail page and its card rendering (as a section child) show the formatted date immediately before/above the title, no console errors.

2026-07-08 12:21 EEST
## Article Skins — Selectable Per-Article Layout Variants

- Backend added `Article.skin` (confirmed live via `docs.jsonld`: `readable`/`writeable`/optional, arbitrary JSON) — stores `{ name: string } | null`, a bare skin-key identifier.
- Full design in `tasks/article-skins-spec.md`. Two swappable "surfaces" per skin, matching how the public app actually renders an article: `DetailView` (full body — an article's own detail page, and the home page's `showContentOnHome` block, which duplicated the same markup inline) and `CardView` (the compact listing card, formerly `StandardPreviewCard` — used on the home page's preview block, a section's children list, and search results). `external_url` articles only get a `CardView` catalog (they never have a detail page).
- New `src/public/skins/` catalog: one directory per article type (`section`/`page`/`external_url`), each with a `default` skin entry — extracted verbatim from the previous hardcoded markup, so existing articles (no `skin` set) render pixel-identical to before. `src/public/skins/registry.ts` resolves `DetailView`/`CardView` by `(type, skin?.name)`, falling back to `default` for anything unset or unrecognized. Shared plumbing (`PreviewLink`, the two `Default*View` implementations) factored out so `page`/`section`'s default skin isn't duplicated.
- Skin catalog *metadata* (key/label/screenshot) lives in `src/shared/config/articleSkins.ts` instead of under `src/public/skins/`, specifically so the `admin` app's picker can read it without crossing the `admin`/`public` import boundary — only the metadata and screenshot assets are shared; the actual `DetailView`/`CardView` React components stay `public`-only.
- `ContentPage.tsx`, `HomePage.tsx`, and `SearchPage.tsx` now resolve every article/child/result's own `DetailView`/`CardView` through the registry instead of a single hardcoded layout — each article's own `skin` governs its own rendering everywhere it appears, per the "everywhere the article is displayed" scope decision. The home page's preview-block "section as a group header" row (image + title + preview, no card chrome) stays unskinned/shared, same as breadcrumbs and children pagination — it's navigational chrome, not a rendering of "how this article displays."
- Admin: `ArticleFormState` gained a `skin` field; new `SkinPickerModal.tsx` (Bootstrap-native, mirrors `FeedbackModal`/`SavingModal`) opened from `ArticleEditorPage.tsx` shows the current type's catalog as a screenshot grid, editable both on create and on edit.
- Verified `tsc -b`, lint, and all 89 tests pass; both `build:public`/`build:admin` succeed. Verified live in a headless browser: admin picker opens, lists the `Default` skin with its screenshot, selecting it round-trips `skin: null` (default) through the save `PATCH`; public home page, a `page` detail page, a `section` detail page, and search results all render with no console errors and no visual difference from before the refactor.

2026-07-08 09:49 EEST
## Site Settings Migrated From Static `settings.json` To Backend `GET /api/site_settings`

- Negotiated the contract with backend across two rounds (`tasks/backend-recommendations-site-settings.md`): confirmed the old `pages` URL-prefix field is now removed from the response entirely (matches the frontend's already-prefix-free URL building from an earlier task), proposed `seo.metaTitle`/`metaDescription` as the home page's meta tags, and flagged `menu.verticalMenuType` being sent as `"tree"` against the frontend's `"all"`/`"accordion"` enum (asked backend to rename, added a defensive `"tree"` → `"all"` normalization on the frontend either way).
- Backend ended up exposing 8 groups, not just the 3 originally discussed — `seo`, `footer`, `urls`, `general`, `menu`, `ui`, `home`, `pagination` — covering nearly the entire previous `settings.json`. Migrated all 8, not just the original 3, since backend had already done the work.
- Added `src/shared/config/siteSettingsApi.ts` (`GET /api/site_settings?names[]=...` for all 8 groups, per-field defensive parsing — a missing group or a field of the wrong type is a parse failure, not a silent default) and `siteSettings.ts` (in-memory cache object + `loadSiteSettings()` fetched once per app session + one getter per moved field, same names/signatures as their old `settings.ts` counterparts so call sites only needed an import-path change).
- `settings.ts`/`settings.json` now hold only `imagePresets`/`staticMenuLinks` — the two fields with no backend equivalent.
- `PublicApp.tsx`/`AdminApp.tsx` now gate their router behind `loadSiteSettings()`: a spinner while loading, and a blocking full-app error screen (no local-defaults fallback) if the fetch or parse fails — several fields (e.g. `urls.isPageShortUrl`/`isSectionShortUrl`) are load-bearing for every link `buildArticleHref` builds, so a silent degrade would produce subtly broken navigation instead of an obvious failure.
- Updated `tests/public-menu-helpers.test.ts`'s `isPageShortUrl`/`isSectionShortUrl` override tests to mutate the new `siteSettingsCache` object directly instead of the old `settings.json` import (mirrors the same "mutate nested properties, restore in `finally`" pattern).
- Verified `tsc`/lint/89 tests pass, and live end-to-end against the real backend in both apps: public site renders `siteName`/`homeTitle`/SEO meta/`verticalMenuType` (`"tree"` correctly normalized to `"all"`) with no console errors; confirmed via network inspection that the admin grid's `itemsPerPage` now comes from the backend's `pagination.articlesItemsPerPage` (`50`) instead of the old local default (`3`).

2026-07-07 23:11 EEST
## Config-Driven Static Menu Links

- Added a `staticMenuLinks` setting (`settings.json`/`settings.ts`): an array of `{ position, items: [{ title, url }] }` groups, `position` being `'top_menu' | 'vertical_menu' | 'footer'` — matches the three existing CMS-driven menu positions (`showInHorizontalMenu`/`showInVerticalMenu`/`showInFooterMenu`) 1:1. New `getStaticMenuLinks(position)` getter.
- Added `buildStaticMenuNodes(position)` to `publicMenuHelpers.ts`, converting a position's configured links into `MenuNode[]` (always `isExternal: true` — a plain `<a>`, never a React Router `<Link>`, since these are never SPA routes regardless of whether the URL is same-origin like `/sitemap.xml` or fully external).
- `PublicLayout.tsx` appends the static nodes to the end of each CMS-built menu (`horizontal`/`vertical`/`footer`) after the existing `buildMenuTree` output. `PublicSidebarAccordionMenu.tsx` (the alternate vertical-menu mode, which bypasses `buildMenuTree` entirely) appends them separately after `buildAccordionMenuItems`, since it doesn't go through `PublicLayout`'s merged `vertical` array.
- Seeded `settings.json` with the spec's own example: a `Sitemap` link under `top_menu`, an `Email` link under `footer` (both output verbatim, no `mailto:`/URL rewriting).
- Added `buildStaticMenuNodes` unit test to `tests/public-menu-helpers.test.ts`.

2026-07-07 22:40 EEST
## Search Results: Inline Match Badge Instead Of Field-Name Labels

- Root-caused a live report (screenshot) that the field-name badges (`Title`/`Preview`/`Content`) rendered above each search result card were "in the wrong place" — replaced them with an inline badge wrapping the actual matched word/phrase, right where it appears in the card's own text, instead of a separate label row.
- Added `escapeHtml`/`highlightSearchMatch` to `publicMenuHelpers.ts`: `highlightSearchMatch` wraps every case-insensitive occurrence of the query in a `.badge` span, replacing only within text nodes (never inside HTML tags/attributes), so it's safe to run on the already-HTML `preview`/`content` field values as well as on `escapeHtml`-escaped plain text (`title`).
- `StandardPreviewCard.tsx` gained an optional `titleHtml` prop (pre-escaped HTML, rendered via `dangerouslySetInnerHTML` inside the existing title link) so the matched word can be highlighted in the title too, not just the body text.
- `SearchPage.tsx`: for each result, picks `preview` (the card's normal default) if the match is there; falls back to `content` if the match is only there (so the highlighted word is actually visible instead of hidden in an unshown field); highlights the title when the match is in `title`.
- Added `escapeHtml`/`highlightSearchMatch` unit tests to `tests/public-menu-helpers.test.ts`.

2026-07-07 22:00 EEST
## Public Site Free-Text Search

- Implemented search per `tasks/frontend-recommendations-article-search.md` (`GET /api/articles?search=...`, OR-matching `title`/`preview`/`content`, case-insensitive substring).
- `PublicSearchForm.tsx`'s "Go" button now navigates to `/search?q=<query>` (empty query is a no-op) instead of doing nothing.
- Added a `/search` route (`PublicRouter.tsx`, before the content catch-all) → new `SearchPage.tsx`: sets the shared title/breadcrumb slots like `ContentPage.tsx`, shows a result count, renders each result as a `StandardPreviewCard`, and paginates with the same "Load more" button + hide-when-short-page rule used everywhere else on the site.
- Added `buildArticleSearchPath`/`searchArticles` to `publicArticlesApi.ts` (manual cursor pagination, `status=2`, mirrors `getArticleChildren`'s shape/rules) and `findSearchMatchFields` to `publicMenuHelpers.ts` (client-side re-derivation of which field(s) matched, since the backend doesn't report it).
- Fixed a bug found while verifying live: the backend doesn't always include `totalItems` on this anonymous endpoint (a previously-known quirk) — the result count now falls back to the number of results actually loaded instead of showing "No results" when there clearly are some.
- Added `buildArticleSearchPath` tests to `tests/public-articles-api.test.ts` and `findSearchMatchFields` tests to `tests/public-menu-helpers.test.ts`.

2026-07-07 21:38 EEST
## Section Children Cards Now Full-Width On The Home Page

- Removed `col-md-4` from the section-children grid in both the preview and content blocks on `HomePage.tsx` — child `StandardPreviewCard`s are now `col-12` (full width) instead of 3-per-row.

2026-07-07 21:15 EEST
## Home Page `<h1>` Aligned With The Search Field; Preview Moved Below It With An `hr` Separator

- `HomePage.tsx` now uses the same shared-grid title slot as `ContentPage.tsx` (`setPageTitle(getHomeTitle())` via `PublicLayoutOutletContext`) instead of rendering its own local `<h1>` inside the content column — the home page's `<h1>` now sits in the layout's title row, top-aligned with the search field, exactly like content pages.
- Reordered the home page body: `showPreviewOnHome` items now render *below* `<h1>` (previously above it), followed by an `<hr className="my-0" />` separator, followed by the `showContentOnHome` items — matching the requested "preview above the line, content below the line" structure.

2026-07-07 20:50 EEST
## Fixed Home Page `<h1>` Sinking When Preview/Content Blocks Are Empty

- Root-caused a live report (screenshot) that `<h1>` sat well below the vertical menu's top edge on the home page: `HomePage.tsx` always rendered a `<div className="d-grid gap-4">` wrapper for the preview/content item lists even when the resolved list was an empty array — an empty grid row still consumes its share of `.public-layout__content`'s `gap-4` row gap, pushing everything after it down by 24px per empty wrapper.
- Both wrappers are now only rendered when their list has at least one item (`items.length > 0`), otherwise nothing is rendered for that slot.
- Verified live: with no articles currently flagged for either list, `<h1>` (and the vertical-menu block) now sit at the exact same top offset, confirmed via `getBoundingClientRect`.

2026-07-07 20:20 EEST
## Removed Redundant `mb-3` From The Public Search Form

- Removed the `mb-3` class from `PublicSearchForm.tsx`'s `<form>` — spacing below the search field is already provided by the shared layout grid's row gap, so the extra margin was doubling up the gap to the vertical menu block beneath it.

2026-07-07 20:05 EEST
## Line-Height `1.01` For All Public Headings

- Added a rule to `public.css` (`.public-app-shell h1..h6 { line-height: 1.01; }`) tightening heading line-height across the public site.

2026-07-07 19:15 EEST
## Shared Grid Layout For Sidebar/Content Row Alignment On Content Pages

- Root-caused a live report (screenshot with reference markup) that a content page's `<h1>` and its first content block sat visibly lower than the search field and vertical-menu block beside them, even though their DOM box tops technically matched — the gap came from each column stacking elements of different heights (search field vs. `<h1>`, then menu box vs. content card) with no shared row boundaries between the two independent flex/grid columns.
- Replaced the ad-hoc `align-content-start` fix (from the previous H1-sinking investigation) with a proper shared 2-row, 2-column CSS Grid (`.public-layout__grid` in `public.css`, `grid-template-areas: "search title" / "sidebar content"` at the `lg` breakpoint, stacked single-column below it) so row boundaries are shared — and therefore top-aligned — between the sidebar and content columns natively, with no hand-tuned pixel offsets.
- `PublicLayout.tsx` now owns the page `<h1>` itself: added `setPageTitle` to `PublicLayoutOutletContext`, rendered conditionally in the grid's `title` area only when a page provides one. `ContentPage.tsx` now calls `setPageTitle(article.title)` (resetting on loading/not-found/unmount) instead of rendering its own `<h1>`; `HomePage.tsx` left its own local `<h1>` unchanged at this point (still resets the shared slot to `''` since its own layout — preview blocks above `<h1>` — didn't fit the shared-row model at the time).
- Verified live via `getBoundingClientRect`: content-page search-field/title tops and menu/content-card tops now match exactly (127px and 205px respectively in the test), with no regression to the home page's existing layout.

2026-07-07 18:40 EEST
## Added The Public Search Field (UI Only)

- Added `PublicSearchForm.tsx`: a Bootstrap `input-group` search field + "Go" button (touching, no gap), placed above the vertical menu block in `PublicLayout.tsx`'s sidebar column.
- Submit is currently a no-op (`preventDefault`, no request/navigation) — search behavior itself is out of scope until a follow-up task defines it.

2026-07-07 18:10 EEST
## Breadcrumbs Moved Above The Vertical Menu; Unified Home Crumb Rule

- Moved `<Breadcrumbs>` out of `HomePage.tsx`/`ContentPage.tsx` and into `PublicLayout.tsx`, rendered once above the sidebar/content row (previously rendered per-page, inside the content column, below the menu's top edge).
- The leading home crumb is now always present, owned centrally by `PublicLayout.tsx`: plain (non-linked) text on the home page itself, a link to `/` with a `title` (tooltip) attribute equal to `siteName` on every other page.
- Renamed `publicMenuHelpers.ts`'s `buildBreadcrumbItems` to `buildBreadcrumbTailItems` — it now returns only the ancestor-chain + active-article tail, not the home crumb; pages hand this tail up to the layout via a new `setBreadcrumbTail` outlet context setter.
- Replaced `Breadcrumbs.tsx`'s positional "last item = active text" rule with an explicit `isActive` field on `BreadcrumbItem` — fixes an edge case where the not-found page's lone home crumb rendered as inert text instead of a link, since it was both first and last in a one-item array.
- Updated `tests/public-menu-helpers.test.ts` for the renamed function and the dropped home crumb; verified live that the home page shows plain "Welcome" text and other pages (including not-found) show a working `/` link with the `CMS Site` tooltip.

2026-07-07 17:40 EEST
## Admin Grid: Omit `isRoot` When Any Filter Is Active

- `ArticlesPage.tsx` no longer sends `isRoot` on `GET /api/articles` whenever `title`, `type`, or `status` filter has a value — search now spans the whole article tree instead of being implicitly scoped to root-level records. Behavior without any active filter is unchanged (`isRoot=true`/`false` by current grid scope).
- Verified live via network interception: an unfiltered request includes `isRoot=true`; typing into the Title filter drops `isRoot` from the request entirely.

2026-07-07 17:05 EEST
## Home Page: Section Children Now Flag-Scoped, With Duplicate-Render Fix

- Root-caused a live report that a `page` article with only `showContentOnHome=true` (not `showPreviewOnHome`) was incorrectly rendering above `<h1>` on the home page: `buildHomeFlaggedItems` (`publicMenuHelpers.ts`) pulled in *all* direct children of a flagged section regardless of the children's own flag value — a section being flagged pulled its children in "on their behalf," per an earlier task's explicit design.
- A child now only appears inside its section's children grid if it carries the same flag as the section itself.
- This surfaced a duplicate-render edge case: an article that is *both* independently flagged and a child of an independently-flagged section would render twice (once standalone, once inside the section's grid). Fixed by skipping a flagged non-section article at the top level when its parent section is also flagged (it already renders inside that section's grid).
- Updated/added tests in `tests/public-menu-helpers.test.ts` for both `buildHomePreviewItems` and `buildHomeContentItems` covering flag-scoped children and the exclusion case. Verified live that the reported article no longer appears above `<h1>`.

2026-07-07 16:45 EEST
## Removed The "more ..." Link From `showContentOnHome` Cards

- `StandardPreviewCard.tsx` gained an optional `showMoreLink` prop (default `true`); the home page's `showContentOnHome` block now passes `showMoreLink={false}` for non-`section` cards, since they already show the full `content` field — a "more ..." link back to the same page was redundant. The `showPreviewOnHome` block (teaser text) is unaffected.

2026-07-07 11:49 EEST
## Removed The `pages` URL Prefix From Public Content Links

- Removed `pages`/`getPagesUrlSegment()` from `settings.json`/`settings.ts` — `section`/`page` content links are now root-relative (`/rootsection/section-1-1` instead of `/pages/rootsection/section-1-1`).
- `PublicRouter.tsx`'s content route is now a plain catch-all (`path="*"`) instead of `` `/${getPagesUrlSegment()}/*` ``.
- `buildArticleHref`/`buildBreadcrumbItems` in `publicMenuHelpers.ts` build paths straight from the root instead of prefixing the configured segment.
- Updated `tests/public-menu-helpers.test.ts`: dropped the now-removed "configured pages prefix" test and all `/pages/...` expectations across `buildArticleHref`/`extractSlugFromPath`/`buildBreadcrumbItems` tests.
- Verified live: direct navigation to a nested content URL without the prefix renders correctly, and every generated link on the home page (menu, breadcrumbs, preview/content cards) is prefix-free.

2026-07-07 11:20 EEST
## Home Page `showContentOnHome` Block, And Preview Text Above Section Children

- Added `showContentOnHome` to `PublicArticleRecord`; added `buildHomeContentItems` to `publicMenuHelpers.ts` (a thin wrapper around the existing preview-list logic, now generalized into `buildHomeFlaggedItems(articles, flag, pageLimit, sectionChildrenLimit)` shared by both `buildHomePreviewItems` and `buildHomeContentItems`).
- `StandardPreviewCard.tsx` gained an optional `text` prop (defaults to `article.preview`) so the same card can render `content` instead.
- `HomePage.tsx`: the `showPreviewOnHome` block above the `H1` now also shows a `section` article's own `preview` text above its children grid (previously only title + children). Replaced the "defined in a follow-up task" placeholder below the `H1` with a real `showContentOnHome` block, independent of the preview block and using the same caps/card styling: non-`section` articles render as a `StandardPreviewCard` showing `content`; `section` articles render title → children grid → a `content` block underneath.
- Added `buildHomeContentItems` unit tests to `tests/public-menu-helpers.test.ts`.
- Verified live against real data (a section flagged for both preview and content, and a page flagged for content only): preview block shows the section's preview text above its children, and the new content block below the `H1` shows the page's full `content` text and the section's title → children → content in the requested order.

2026-07-07 10:40 EEST
## Fixed Embedded `parent` Object Not Resolving In The Article Editor Form

- Root-caused a live report of `Root articles must use type \`section\`.` incorrectly blocking save on an existing `page` article that clearly had a parent section: `createArticleFormState`'s `parseParentIdFromIri` only accepted a string IRI, but the backend now returns `article.parent` as an embedded object (`{ "@id": ..., "type": "section", ... }`) on read — silently resolving to an empty `parent` and tripping the root-level validation rule. A pre-existing test had locked in this behavior (`assert.equal(form.parent, '')` for an embedded parent object), which is why it went unnoticed.
- Added `resolveParentId()` in `articleFormTypes.ts`, handling both a string IRI and an embedded object (`parent.id` first, falling back to parsing `parent['@id']`); `createArticleFormState` now uses it.
- Updated the test that had encoded the bug, and added a second test covering the `parent.id`-over-`@id` precedence.
- Verified live (headless browser, auth check bypassed via network interception, same article that triggered the report): the hidden `parent` field now correctly resolves to the real parent id, and submitting the form no longer raises the root-level validation error.

2026-07-07 10:05 EEST
## New Article Editor Default Status Set To "New"

- Changed `emptyArticleFormState.status` in `articleFormTypes.ts` from `'2'` (Active) to `'1'` (New) — the `Status` dropdown now defaults to `New` when creating an article, instead of `Active`. Editing an existing article is unaffected (`createArticleFormState` still reads the real `article.status`).
- Fixed two tests (`tests/article-api-helpers.test.ts`, `tests/public-articles-api.test.ts`) that hardcoded `itemsPerPage=10` in their expected URLs — they now read `getArticlesItemsPerPage()` from `settings.json` instead, so they stay correct after the setting's value was changed for manual testing.

2026-07-07 10:00 EEST
## Section Preview And Content Combined Into One Block On Content Pages

- `ContentPage.tsx`: for `type=section` articles, `preview` and `content` now render together inside one `.public-card` block (preview text on top, content below), matching the layout already used for non-`section` types instead of `preview` sitting outside any card above a separately-boxed `content`.
- Verified live against `rootSection` (real `preview`/`content` values): both fields now appear inside the same white card, image/gallery and children-list behavior unchanged.

2026-07-07 09:56 EEST
## Configurable `itemsPerPage`, Gallery Cursor Pagination Toggle, And Load-More Button Rule

- Added `articlesItemsPerPage` (default `10`), `articleImagesItemsPerPage` (default `10`), and `useArticleImagesCursorPagination` (default `false`) to `settings.json`/`settings.ts`.
- `GET /api/articles` requests now always send an explicit `itemsPerPage`: admin `articlesApiHelpers.buildArticleCollectionPath` and public `publicArticlesApi` (`getPublishedArticles`, `buildArticleChildrenPath`).
- `GET /api/article_images` requests branch on `useArticleImagesCursorPagination` in both `articleImagesApi.ts` (admin) and `publicArticleImagesApi.ts` (public): `false` (default) keeps the existing single-request `order[position]=asc` shape, now with `itemsPerPage` attached; `true` switches to an internal `order[id]=desc` + `id[lt]` cursor loop that fetches the full image set across pages (gallery order becomes `id`-desc while enabled, a known trade-off since the two orderings can't combine per the backend contract).
- Admin `ArticlesPage`'s cursor "Load next slice" button and public `ContentPage`'s section-children "Load more" button now only render when the last fetched page returned at least `itemsPerPage` records — a page returning fewer, even with a `view.next` link present, is now treated as the end of the list and the button is omitted entirely (previously always rendered, disabled with a "No more results" label).
- Updated `tests/article-api-helpers.test.ts` and `tests/public-articles-api.test.ts` for the new `itemsPerPage` query param.
- Spec: `tasks/pagination-itemsperpage-and-gallery-cursor-spec.md`; tracked as `TODO.md` item 24.
- Investigated a report of a missing "Load next slice" button with `articlesItemsPerPage=3`: reproduced the exact scenario (same data, real backend, headless browser with the admin auth check bypassed via network interception) and confirmed the button renders correctly — the original screenshot had simply been cropped above the grid's footer row.

2026-07-07 08:10 EEST
## Content Page Hero Image, Gallery Lightbox, And Unified Preview+Content Block

- Added `pickMainImage`/`pickMainImagePath`/`buildGallerySlides` to `publicArticleImagesApi.ts`: the detail-page hero image is only shown when an image is explicitly flagged `isMain` (no fallback to the first image, unlike `pickPreviewImagePath`), using its largest available variant; gallery slides are built from all of the article's images.
- `ContentPage.tsx` reworked into a two-column layout: left column shows the main image (clickable, opens a `yet-another-react-lightbox` gallery of all article images starting at the main one); right column shows preview/content. Removed the previous full thumbnail grid at the bottom of the page.
- Added `showPagePreview` (boolean, default `true`) to `settings.json`/`settings.ts`; when enabled, non-`section` article types now render `preview` and `content` combined in one `.public-card` block instead of `content` alone. `section` type preview/children/content layout is unchanged.
- Added `.public-content__image-trigger`/`.public-content__image` styles to `public.css`.
- Verified live via headless Chromium: layout renders image left/content right, clicking the image opens the lightbox with working prev/next navigation across multiple images, and articles without a flagged main image correctly fall back to a full-width content block with no image/gallery trigger.

2026-07-07 00:18 EEST
## Section Content Page Layout

- Added `getArticleChildren(parentId, cursorPath?)` (and pure `buildArticleChildrenPath`) to `publicArticlesApi.ts`: fetches one `parentId`-filtered, `order[id]=desc` cursor page of a section's direct children at a time, for manual "Load more" pagination (does not auto-follow `view.next` internally, unlike `getPublishedArticles`).
- `ContentPage.tsx` now gives `type=section` articles a dedicated layout: `h1` → `preview` text → the section's direct children as `StandardPreviewCard`s → a "Load more" cursor-pagination button → the `content` text. Non-`section` articles keep the original `h1` → `content` layout.
- Fixed extensionless relative imports in `publicArticlesApi.ts`/`publicArticleImagesApi.ts` (`httpClient`/`env` imports) that only surfaced once a test imported these modules directly instead of type-only.

2026-07-07 00:00 EEST
## Home Page Preview Blocks

- Added `showPreviewOnHome` to `PublicArticleRecord` and a new `buildHomePreviewItems` helper (`publicMenuHelpers.ts`) that splits `showPreviewOnHome` articles into standalone (`page`/`external_url`) items capped at `homePreviewPageLimit`, and `section` items (uncapped at the top level) each carrying their own direct children capped at `homePreviewSectionChildrenLimit`.
- Added `homePreviewPageLimit` (default `5`) and `homePreviewSectionChildrenLimit` (default `6`) to `settings.json`/`settings.ts`.
- Added `pickPreviewImagePath` to `publicArticleImagesApi.ts` (prefers the `isMain` image, smallest available variant path).
- Added shared `StandardPreviewCard`/`PreviewLink` components (`src/public/components/StandardPreviewCard.tsx`): image left (if any) + title/preview text/"more ..." link right, with `title`/`alt` attributes set to the article's title on every link and image.
- `HomePage.tsx` now renders this list above the `<h1>`: standalone items stacked one per row, sections as a title link followed by a 3-per-row grid of their children's preview cards. Reuses the existing `LoadingModal`/`showPageLoadingModal` setting while the article/image data loads.

2026-07-06 23:34 EEST
## Configurable Public Loading Modal

- Added `showPageLoadingModal` (boolean, default `true`) to `settings.json`/`settings.ts` (`getShowPageLoadingModal()`).
- `PublicLayout.tsx` and `ContentPage.tsx` now gate the `LoadingModal` on this setting instead of always showing it.

2026-07-06 23:25 EEST
## Public Site Loading Modal

- Added a shared `LoadingModal` component (`src/public/components/LoadingModal.tsx`) with its own `.public-loading-*` styles in `public.css`, mirroring the admin `SavingModal` pattern (public-only, no cross-app import).
- `PublicLayout.tsx` now shows the modal until its initial menu fetch settles, instead of briefly rendering the navbar/sidebar/footer with empty menus.
- `ContentPage.tsx` now shows the modal instead of a bare "Loading…" text card while fetching the article and its images.

2026-07-06 23:12 EEST
## Admin Article Status Filter And Editor Form Cleanup

- Replaced the admin articles grid's `Publication`/`publicationStatus` filter with a `Status` filter driven by the real backend `status` field (`StatusDictionary.php`: New/Active/In review/Deleted).
- Removed the hardcoded `status: '2'` default from the grid's collection query — the grid now shows all statuses by default, and status-based restriction only ever happens via the explicit filter.
- Renamed the grid's `Publication` column to `Status`, and updated `ArticleGridFilters`/localStorage persistence accordingly.
- Removed the "Publication Status" dropdown from the article editor form, leaving only the "Status" field editable; `publicationStatus` continues to round-trip silently through the existing article payload.
- Removed a stray "Write payloads convert `parent` to IRI automatically" sentence from the editor form's helper text.
- Removed the "Deleted" option from the editor form's `Status` dropdown — the grid's `Status` filter still includes `Deleted` for viewing already soft-deleted records.

2026-07-04 08:56 EEST
## Frontend Baseline And Admin Auth

- Bootstrapped the repository with `Vite`, `React`, `TypeScript`, and `Bootstrap`.
- Added isolated `public` and `admin` entrypoints with separate build outputs.
- Introduced a shared runtime layer for configuration, HTTP transport, and shared types.
- Implemented the admin shell with guarded routing, login page, dashboard shell, and session bootstrap.
- Wired admin authentication to backend security routes outside `/api`:
  - `POST /admin/login`
  - `GET /admin/me`
- Added local backend-origin fallback logic for development, including configurable `VITE_BACKEND_PORT`.
- Added project documentation for architecture, environment variables, commands, and current scope.
- Added planning artifacts in `tasks/base-user.mb` and `TODO.md`.

2026-07-04 15:10 EEST
## Article Admin Listing, Cursor Pagination, And Move Controls

- Added the first real admin resource screen for `articles`.
- Switched the canonical article listing to backend-aligned cursor pagination:
  - `GET /api/articles?order[id]=desc`
  - Hydra `view.next` navigation
  - JWT-protected collection loading
- Kept `parentId` as a UUID query parameter and preserved IRI usage for write-side `parent`.
- Added a separate business-order mode for article management with `order[position]=asc`.
- Added `move up` and `move down` controls for the `position` management mode using:
  - `POST /api/articles/{id}/move`
- Added minimal automated tests for article API path building and move endpoint path generation.
- Added create/edit article form support in the admin resource screen:
  - `POST /api/articles`
  - `PATCH /api/articles/{id}`
  - explicit `parent` IRI input
  - backend-driven empty slug generation
- Extended automated tests to cover article write-payload normalization.
- Added soft delete and restore actions to the admin article editor using `status` and `deletedAt`.
- Added client-side validation hints aligned with the current backend contract:
  - only `section` at root level
  - known parent should be `section`
  - `external_url` requires `url`
- Extended automated tests to cover article form validation and delete/restore state helpers.
- Moved the article create/edit form from the list page onto dedicated admin routes:
  - `/articles/new`
  - `/articles/:articleId`
- Added single-article loading for the editor via `GET /api/articles/{id}`.
- Replaced plain `textarea` inputs for article `preview` and `content` with `tiptap` rich-text editors on the dedicated article editor page.
- Lazy-loaded the article editor route so `tiptap` is fetched only when the editor page is opened.
- Reworked the article grid into section-aware navigation:
  - current parent UUID is sent to backend collection requests when browsing children
  - section titles open the same grid for child elements
  - breadcrumbs render the current section path
- Added grid actions and bulk selection:
  - row-level edit and delete
  - row-level child creation menu for `section`
  - first-column checkbox selection and select-all for the current grid
  - bulk delete with confirm messaging
- Removed type selection from the form and now derive create context from the grid action that opened the editor.

2026-07-06 09:56 EEST
## Reusable Media File Uploader And Article Gallery

- Implemented the reusable `MediaFileUploader` component from `tasks/media-file-uploader-engineering-spec.md` in `src/admin/components/media/`, on Bootstrap-native markup instead of the originally specified Material UI:
  - `mediaTypes.ts` for the normalized `MediaItem`/`ImageVariant`/props contract
  - `mediaItemHelpers.ts` for position recalculation, single-main enforcement, reorder, and removal
  - `mediaValidation.ts` for file type/size/`maxFiles` validation
  - `mediaProcessing.ts` for client-side EXIF-corrected decode (`createImageBitmap`) and canvas resize/pad per image preset
  - `mediaExport.ts` for explicit `exportMediaItemsWithBase64` save/export flow
  - `MediaUploadDropzone.tsx`, `MediaCard.tsx`, `MediaFileUploader.tsx` for drag-and-drop upload, per-card loading/ready/existing/error states, main-image toggle, description field, and drag reorder
  - gallery viewing via `yet-another-react-lightbox` (keyboard, swipe, and mobile support)
- Added unit tests for the pure logic modules: `tests/media-item-helpers.test.ts` and `tests/media-validation.test.ts`.
- Wired `MediaFileUploader` into the article editor (`ArticleEditorPage.tsx`) as a "Gallery" section, added as a local-only `images` field on `ArticleFormState`.
- Confirmed against `http://127.0.0.1:8000/api/docs.jsonld` that the `Article` resource has no media/image field and no `Media` resource exists yet, so the gallery is not sent through `toArticleUpsertPayload` and does not persist across reloads.
- Added `tasks/backend-recommendations-media-uploader.md` describing the proposed backend resource shape, required endpoints, base64-vs-multipart transport decision, delete/reorder/`isMain` contracts, and reusability requirements across future admin resources beyond articles.

2026-07-06 16:11 EEST
## Article Gallery Persistence, Feedback/Saving Modals, And Session-Expiry Redirect

- Wired the article gallery to the real backend `ArticleImage` resource confirmed in `tasks/answeres.md` and planned in `tasks/article-gallery-persistence-spec.md`:
  - added `articleImagesApi.ts` and `articleImagesApiHelpers.ts` for `GET/POST /api/article_images`, `PATCH` (description/isMain/position only), and `DELETE`
  - `ArticleEditorPage.tsx` now loads the existing gallery on edit via `article.id` filter and maps it into `MediaItem[]`
  - deleting an already-saved image calls `DELETE` immediately through `onRemoveRequest`; new local images are removed client-side only
  - after a successful article create/update, new/changed gallery images are exported via `exportMediaItemsWithBase64` and persisted sequentially (`POST` for new items, `PATCH` for existing ones)
- Added `src/shared/config/settings.json` and `settings.ts` as a static, shared JSON settings layer; `imagePresets` (currently `article`) now live there instead of being hardcoded in `ArticleEditorPage.tsx`.
- Reworked feedback UI into a shared, standard component instead of ad-hoc inline alerts:
  - added `FeedbackModal.tsx` (modal) and `Feedback.tsx` (routing wrapper), used across `LoginPage`, `ArticlesPage`, `ArticleEditorPage`, and `MediaFileUploader`
  - fixed policy: `error` always renders as a modal, `success`/`warning`/`info` always render as an inline block; this is no longer configurable through settings
- Added `SavingModal.tsx`, a non-dismissible spinner modal shown for the full duration of the article + gallery save flow in `ArticleEditorPage.tsx`.
- Added `useAdminApiErrorHandler` in `src/admin/auth/`: any authenticated request that returns `401` now calls the existing `logout()` from `AdminAuthContext`, which clears the session and lets the existing `AdminRoute` guard redirect to `/login`. Replaced the per-page local `getErrorMessage` helpers in `ArticlesPage.tsx` and `ArticleEditorPage.tsx` with this shared hook.
- Removed the "Query rules" callout from the articles grid header.
- Fixed the articles grid breadcrumbs: `Root` is now a link back to `/articles` whenever the grid is scoped to a child section, matching the existing pattern for intermediate breadcrumb items.
- Verified end-to-end against the real backend (login, image upload, save, spinner, success/error feedback, and session-expiry redirect), including a direct comparison of the same large `article_images` payload via `curl`, headless-browser `fetch`, and the real admin UI to rule out a frontend/backend performance issue reported in `tasks/bugs.txt`.

2026-07-06 18:47 EEST
## Public Homepage Layout, And Admin Breadcrumb/`parentChain` Fix Confirmed Live

- Implemented the public homepage layout per `tasks/public-homepage-layout-spec.md`:
  - `PublicLayout.tsx` is now the shared shell for all future public pages: navbar with logo + horizontal menu, sidebar with a nested vertical menu, sticky footer with a nested footer menu, and a content column rendered through `Outlet`
  - added `src/public/features/articles/publicArticlesApi.ts` (anonymous `GET /api/articles?publicationStatus=2&order[position]=asc`, following `view.next` until a page comes back empty) and `publicMenuHelpers.ts` (pure `buildMenuTree`/`buildMenuNodeHref`, covered by `tests/public-menu-helpers.test.ts`)
  - added `PublicNavbar.tsx`/`PublicHorizontalMenu.tsx` (click-to-toggle nested dropdown), `PublicSidebarMenu.tsx` (nested accordion), `PublicFooter.tsx` (always-expanded nested list), and `Breadcrumbs.tsx`
  - added `siteName`, `homeTitle`, `logoUrl` to `src/shared/config/settings.json`/`settings.ts`; `HomePage.tsx` now renders empty breadcrumbs and an H1 from `homeTitle`, with content composition explicitly deferred to a follow-up task
- Backend opened anonymous (no-JWT) `GET /api/articles` access during this task and started returning `parentChain`/`level`/`isRoot` on `Article` responses.
- Investigated a report that the admin articles grid breadcrumbs only showed `Root > active` with no intermediate parents: confirmed live that the existing breadcrumb code (reading `parentChain`) was already correct — the gap was purely that backend had not been returning `parentChain` yet. Verified against a live 3-level-deep hierarchy that breadcrumbs now render the full chain correctly; no frontend change was needed.
- Fixed a real bug found while verifying the public homepage against live data: `publicArticlesApi.ts`'s `view.next` pagination loop could follow a trailing cursor link that the backend returns past the end of the collection (`id[lt]=-11` style, mirroring a known quirk already guarded against in the admin article list); now stops once a page returns no members, regardless of `view.next`.

2026-07-06 19:32 EEST
## Public Nested Section/Page URL Scheme

- Added `buildArticleHref(article)` in `publicMenuHelpers.ts`, building the public nested URL from an article's `parentChain` slugs plus its own `slug`:
  - `type=section` → `/section/<ancestor-slugs>/<own-slug>`
  - `type=page` → `/page/<ancestor-slugs>/<own-slug>.html`
  - `type=external_url` → unchanged, uses the raw `url` field
- `MenuNode` now stores a precomputed `href`/`isExternal` instead of raw `slug`/`type`/`url`; `PublicHorizontalMenu.tsx`, `PublicSidebarMenu.tsx`, and `PublicFooter.tsx` simplified to just render `node.href`.
- Changed the public article visibility filter in `publicArticlesApi.ts` from `publicationStatus=2` to `status=2`, plus a client-side `publishedAt <= now` check (articles with no `publishedAt` are treated as visible).
- Extended `tests/public-menu-helpers.test.ts` for `buildArticleHref` (nested section/page paths, root-level, missing slug, `external_url`).
- Verified end-to-end against a fresh isolated 3-level test hierarchy (root section → mid section → leaf page) that rendered hrefs match the scheme exactly; switched to isolated test data after noticing the previously reused shared test articles were being concurrently edited in a live session, which had briefly broken an earlier verification pass.

2026-07-06 19:41 EEST
## Fixed Duplicate React Keys In Public Menus (Cursor/Sort Order Mismatch)

- Root-caused a `tasks/bugs.txt` report of "Encountered two children with the same key" plus `No routes matched location "/section/..."` console warnings on the public homepage:
  - the duplicate key came from `publicArticlesApi.getPublishedArticles()` requesting `order[position]=asc` while following the backend's `view.next`, which is cursor-paginated by `id[lt]`/`id[gt]` — since `id` and `position` don't correlate, the "next page" cursor returned an overlapping, near-identical set of articles instead of the remaining ones, duplicating entries in the fetched list and therefore in the rendered menu tree
  - the "No routes matched" warning is expected, not a bug: the previous task deliberately scoped only href generation, not the `/section/*`/`/page/*` route resolvers
- Fixed by requesting `order[id]=desc` instead (the only sort order the backend's `id`-based cursor pagination is valid for, matching the existing convention documented in `tasks/frontend-recommendations-pagination.md`); display order by `position` is unaffected since `buildMenuTree` already re-sorts client-side.
- Added a defensive `deduplicateById` pass over the fetched articles in `publicArticlesApi.ts` as a belt-and-suspenders guard against this class of bug.
- Verified live: the previous query's second page returned nearly the same article set as the first page (confirmed via direct API calls); after the fix, the second page for the same dataset correctly returns empty, and the browser console shows no duplicate-key warnings on the public homepage.

2026-07-06 21:08 EEST
## Public Content Page Loading By Slug, Unified `/pages/*` URL Prefix

- Implemented `tasks/public-content-page-loading-spec.md`:
  - `src/shared/config/settings.json`/`settings.ts` gain `pages` (single URL prefix for both `section` and `page` articles, replacing the separate `section`/`page` words), `isPageShortUrl`, and `isSectionShortUrl` (independent short-vs-nested toggles per type; short drops `parentChain` ancestor segments and uses only the article's own slug)
  - `buildArticleHref` in `publicMenuHelpers.ts` rewritten around these settings; `external_url` behavior unchanged
  - added `extractSlugFromPath(pathname)` — takes the last URL segment and strips a trailing `.html`, independent of URL depth/style
  - added `getArticleBySlug(slug)` to `publicArticlesApi.ts` (`GET /api/articles?slug=<slug>&status=2`, reusing the existing `publishedAt <= now` visibility check)
  - added `src/public/features/articles/publicArticleImagesApi.ts`, a new anonymous, public-scoped counterpart to the admin `articleImagesApi.ts` (read-only `GET /api/article_images?article.id=...`)
  - added `src/public/pages/ContentPage.tsx` and a catch-all `/${pages}/*` route in `PublicRouter.tsx`: resolves the clicked article by slug, sets `document.title` (`metaTitle` falling back to `title`) and `<meta name="description">` (cleaned up on unmount), and renders the H1, content, and images; shows a not-found state when no published article matches
- `settings.ts` now imports its JSON with the `with { type: 'json' }` attribute (needed for the Node test runner; Vite already handled bare JSON imports and continues to work with the attribute present).
- Extended `tests/public-menu-helpers.test.ts` for the unified prefix, both short-style toggles, and `extractSlugFromPath`.
- Verified end-to-end against a live test hierarchy (section → page with content, meta title/description, and an image): clicking the sidebar link navigated to the correct nested `/pages/.../....html` URL, loaded the right `document.title`/meta description/H1/content/image, and an unknown slug correctly showed the not-found state. Test articles and image cleaned up afterward.

2026-07-06 21:31 EEST
## Generated Favicon

- Added `public/favicon.ico` (multi-resolution: 16/32/48/64px), generated from a rounded-square monogram in the app's existing accent color (`--app-accent`) with the first letter of `siteName`.
- Linked it via `<link rel="icon" type="image/x-icon" href="/favicon.ico">` in both `index.html` and `admin.html`; served correctly by Vite from the new project-root `public/` directory for both entrypoints.

2026-07-06 21:47 EEST
## Public Content Page Breadcrumbs

- Implemented `tasks/public-content-breadcrumbs-spec.md`: added `buildBreadcrumbItems(article)` to `publicMenuHelpers.ts`, building a `Root`(home)` > ... > active` trail from `parentChain` — the home crumb label comes from the `homeTitle` setting, and ancestor links are computed directly from `parentChain` slugs using the existing section URL rules (`pages` prefix + `isSectionShortUrl`), since every `parentChain` ancestor is guaranteed to be a `section`.
- Wired `<Breadcrumbs items={buildBreadcrumbItems(article)} />` above the `H1` in `ContentPage.tsx` (only in the `ready` state); the existing `Breadcrumbs.tsx` component and `HomePage.tsx` (still passing an empty array) are unchanged.
- Extended `tests/public-menu-helpers.test.ts` for `buildBreadcrumbItems` (root-level article, multi-level nested, short section style).
- Verified end-to-end against a live 3-level test hierarchy: breadcrumb trail rendered correctly above the `H1` with working nested links, and clicking an ancestor crumb navigated to and rendered that section's own page correctly.

2026-07-06 21:54 EEST
## Home Page Meta Tags From Config

- Added `homeMetaTitle`/`homeMetaDescription` to `src/shared/config/settings.json`/`settings.ts`, mirroring the `title`/`metaTitle`/`metaDescription` distinction already used for articles.
- `HomePage.tsx` now sets `document.title` (`homeMetaTitle || homeTitle`) and `<meta name="description">` on mount, resetting both on unmount — same lifecycle already used by `ContentPage.tsx`.
- Extracted the previously `ContentPage.tsx`-local `setMetaDescription` helper into `src/public/utils/pageMeta.ts` so both pages share one implementation instead of duplicating it.
- Verified live: `document.title` and the meta description tag on `/` match the configured `homeMetaTitle`/`homeMetaDescription` values.

2026-07-06 22:39 EEST
## Configurable Vertical Menu Modes (`all` / `accordion`)

- Implemented `tasks/public-vertical-menu-modes-spec.md` (from `tasks/vertical_menu.md`):
  - added `verticalMenuType` (`"all" | "accordion"`, default `"all"`) to `settings.json`/`settings.ts`
  - added `isRoot` to `PublicArticleRecord` (already returned by the backend)
  - added `buildAccordionMenuItems(articles, currentSlug)` to `publicMenuHelpers.ts`: a pure, route-driven function (no manual expand/collapse state) — `null`/home slug returns `isRoot && showInVerticalMenu` articles flat; otherwise resolves the current article by slug from the **full** article list (regardless of its own flag) and returns it as an active node followed by its direct `showInVerticalMenu=true` children only, dropping ancestors and siblings entirely; falls back to the root list if the slug matches nothing
  - `MenuNode` gained an optional `isActive` field
  - new `PublicSidebarAccordionMenu.tsx` component; `PublicSidebarMenu.tsx` (the existing `all`-mode nested tree) gained a pinned `Home` link (from `homeTitle`), now present in both modes
  - `PublicLayout.tsx` now keeps the full fetched article list in state (previously discarded after building the three menu trees) and switches between the two sidebar components via `getVerticalMenuType()`
- Added 5 unit tests for `buildAccordionMenuItems` (home/root state, drilling into a root item, drilling into a nested child, a leaf with no children, unknown-slug fallback).
- Verified end-to-end against the exact example from `tasks/vertical_menu.md`: navigating Home → Root 2 → Section 2 reproduced the described drill-down precisely (siblings and the previous parent disappear at each step), and `all` mode was re-checked afterward to confirm the full tree with siblings still renders correctly with `Home` added.
