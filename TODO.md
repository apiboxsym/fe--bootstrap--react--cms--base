# TODO

## Planned Architecture Tasks

1. Define a repository structure with strongly isolated `admin` and `public` applications.
Description: keep separate entrypoints, separate build flows, and no direct imports between `admin` and `public`.

2. Define the minimal `shared` layer.
Description: keep only neutral modules in shared scope such as runtime config, base API client, shared types, and generic utilities.

3. Design the `admin` authentication boundary.
Description: integrate the existing backend login, add protected routing, and keep auth logic completely inside the admin application.

4. Build the `admin` shell first.
Description: establish layout, navigation, route protection, and the baseline runtime needed for future dashboards, CRUD, relation flows, and bulk operations.

5. Implement the first admin CRUD resource as the reference pattern.
Description: use one real entity to define page structure, API access patterns, mutation flows, and reusable admin conventions.

6. Keep the `public` application SSR-ready without implementing SSR yet.
Description: structure public pages and features so SEO-oriented SSR can be introduced later without large-scale refactoring.

7. Align the admin article list with cursor-based backend pagination.
Description: replace page-based loading with Hydra `view.next` navigation and canonical `order[id]=desc` requests while keeping `parentId` as UUID.

8. Return article editor saves back to the contextual grid with a flash notice.
Description: after successful create or edit, navigate back to the matching article list scope, show `Record saved successfully` above the grid, and keep breadcrumb parent links intact.

9. Align articles grid root loading, child loading, breadcrumbs, and editor return flow with `isRoot` and `parentChain`. (Done)
Description: load default grid scope with `isRoot=true`, load child scopes with `isRoot=false`, build breadcrumbs from backend `parentChain`, persist the last visited grid route in `localStorage` for save/cancel return, and add a refresh button before `Delete selection`.
Status: verified end-to-end against a live 3-level-deep test hierarchy — breadcrumbs now render the full `Root > ... > active` chain once backend started returning `parentChain` on `Article` responses.

10. Define the implementation-ready contract for a reusable media file uploader. (Done)
Description: formalize the normalized `value` shape, controlled React props, loading/error/existing card states, parent-driven delete flow, and explicit save/export-to-base64 behavior for the Material UI uploader before implementation starts.
Status: contract defined in `tasks/media-file-uploader-engineering-spec.md` and implemented as `MediaFileUploader` in `src/admin/components/media/` (Bootstrap-native instead of Material UI). Wired into the article editor as a local-only gallery field pending backend media support — see `tasks/backend-recommendations-media-uploader.md`.

11. Persist the article gallery against the real `ArticleImage` backend resource. (Done)
Description: replace the local-only `images` state in the article editor with real load/create/update/delete calls against `/api/article_images`, following the order: save the article first, use the returned id to attach new images, and load the existing gallery on edit open.
Status: implemented per `tasks/article-gallery-persistence-spec.md` and verified end-to-end against the real backend (load on edit, immediate delete for saved images, create/update on article save).

12. Build the public homepage layout shell (`PublicLayout`). (Done)
Description: navbar (logo + horizontal menu), left sidebar (vertical menu), content area (breadcrumbs + H1 + placeholder), and sticky footer (footer menu), with menu items sourced from `Article` `showInHorizontalMenu`/`showInVerticalMenu`/`showInFooterMenu` flags at any nesting depth.
Status: implemented per `tasks/public-homepage-layout-spec.md`. Backend opened anonymous `GET /api/articles` access during this task, which also unblocks the previously local-only article gallery follow-ups. Article/page routing and home content composition remain explicitly deferred to future tasks.

13. Build the public nested `/section/*` and `/page/*` URL scheme for links. (Done)
Description: generate hrefs for public menus/breadcrumbs from `parentChain` + own `slug` — `/section/<ancestor-slugs>/<own-slug>` for `section` articles, `/page/<ancestor-slugs>/<own-slug>.html` for `page` articles, unchanged raw `url` for `external_url`. Public visibility filter uses `status=2` plus a client-side `publishedAt <= now` check (missing `publishedAt` counts as visible).
Status: implemented in `publicMenuHelpers.ts`/`publicArticlesApi.ts`, covered by `tests/public-menu-helpers.test.ts`, and verified end-to-end against an isolated 3-level test hierarchy. Scope was href generation only — the actual `/section/*`/`/page/*` routes that resolve and render a page by this URL are still deferred to a future task.

14. Fix duplicate React keys in public menus reported in `tasks/bugs.txt`. (Done)
Description: `publicArticlesApi.getPublishedArticles()` requested `order[position]=asc` but followed the backend's `id[lt]`/`id[gt]` cursor pagination (`view.next`), which is only a valid contract for `order[id]` sorting — since `id` and `position` don't correlate, the "next page" returned an overlapping set of articles, duplicating entries and React keys in the rendered menu tree. The accompanying "No routes matched location /section/..." console warning is expected, not a bug — page/route resolution for these URLs is still deferred per item 13.
Status: fixed by requesting `order[id]=desc` instead (matching the canonical cursor-safe order already documented in `tasks/frontend-recommendations-pagination.md`); client-side `position` sorting in `buildMenuTree` is unaffected. Added a defensive `deduplicateById` pass as a second safeguard. Verified live that the previous query duplicated pages and the fixed query does not; confirmed no duplicate-key console warnings on the public homepage after the fix.

15. Resolve public content pages by slug and unify the section/page URL prefix. (Done)
Description: single configurable `pages` URL prefix for both `section` and `page` articles (distinguished only by `.html`), independent `isPageShortUrl`/`isSectionShortUrl` short-vs-nested toggles, a catch-all public route that extracts the last URL slug, fetches the matching published article (title/content/meta tags/images), and renders it. Section and page render identically for now; child-listing for sections is deferred.
Status: implemented per `tasks/public-content-page-loading-spec.md` — `ContentPage.tsx`, `publicArticleImagesApi.ts`, `getArticleBySlug`, and the updated `buildArticleHref`/settings. Verified end-to-end against a live test hierarchy: nested URL resolves correctly, `document.title`/meta description/H1/content/image all load, and an unknown slug renders the not-found state.

16. Add breadcrumbs above the H1 on public content pages. (Done)
Description: mirror the admin articles grid's `Root > ... > active` breadcrumb pattern on `ContentPage.tsx`, but with real public URL links. Root/home crumb label comes from the `homeTitle` setting; ancestor links are computed directly from `parentChain` using the existing section URL rules (`pages` prefix + `isSectionShortUrl`), since every `parentChain` ancestor is guaranteed to be a `section`.
Status: implemented per `tasks/public-content-breadcrumbs-spec.md` — `buildBreadcrumbItems` in `publicMenuHelpers.ts`, wired above the `H1` in `ContentPage.tsx` (reusing the existing `Breadcrumbs.tsx` component unchanged). Verified end-to-end against a live 3-level test hierarchy: correct nested hrefs, active trailing crumb, and working navigation on ancestor click.

17. Load the home page's meta tags from config. (Done)
Description: `document.title`/`<meta name="description">` for `/` should come from `settings.json`, mirroring the `metaTitle`/`metaDescription` pattern already used for content pages instead of the static tags in `index.html`.
Status: added `homeMetaTitle`/`homeMetaDescription` to `settings.json`/`settings.ts`; `HomePage.tsx` sets them on mount (`document.title = homeMetaTitle || homeTitle`) and resets on unmount, same lifecycle as `ContentPage.tsx`. Extracted the shared `setMetaDescription` helper into `src/public/utils/pageMeta.ts` to avoid duplicating it between the two pages. Verified live: `document.title` and meta description match the configured values.

18. Add configurable vertical menu modes (`all` / `accordion`). (Done)
Description: `verticalMenuType` setting — `all` keeps the current full nested tree; `accordion` shows a route-driven drill-down (`Home` + current page + its direct children only, recomputed on every navigation, no manual expand/collapse state). `Home` entry added to both modes.
Status: implemented per `tasks/public-vertical-menu-modes-spec.md` — `buildAccordionMenuItems` in `publicMenuHelpers.ts`, new `PublicSidebarAccordionMenu.tsx`, `Home` link added to `PublicSidebarMenu.tsx`, `PublicLayout.tsx` keeps the full article list and switches component by `getVerticalMenuType()`. Verified end-to-end against the exact `tasks/vertical_menu.md` example (Root 2 → Section 2 drill-down) and confirmed `all` mode still shows the full tree with siblings after adding `Home`.

19. Replace the admin grid's `Publication`/`publicationStatus` filter with a `Status` filter driven by the backend `status` field, and stop defaulting the grid to `status=2`. (Done)
Description: the article grid was hardcoding `status: '2'` on every `getCollection` call regardless of the filter UI, and the filter itself exposed `publicationStatus` (Draft/Published/Archived) instead of the real `status` field (`StatusDictionary.php`: 1=New, 2=Active, 3=In review, 4=Deleted). Any status-based restriction in the admin grid should only ever come from the explicit filter, never a hardcoded default.
Status: removed the hardcoded `status: '2'` from `ArticlesPage.tsx`'s collection filters; renamed the filter state/UI from `publicationStatus`/"Publication" to `status`/"Status" with options sourced from `StatusDictionary.php`; renamed the grid column header and cell from `Publication`/`article.publicationStatus` to `Status`/`article.status`; updated `ArticleGridFilters` in `articlesGridStorage.ts` (localStorage persistence) to match. Verified live: grid loads all statuses by default, filtering by each `Status` option returns the expected records.

20. Remove the "Publication Status" field from the article editor form. (Done)
Description: the editor form had a separate "Publication Status" dropdown (Draft/Published/Archived) alongside the "Status" dropdown; only "Status" should be user-editable in the form.
Status: removed the "Publication Status" `<select>` and its now-unused `publicationStatusOptions` constant from `ArticleEditorPage.tsx`, leaving a single standalone "Status" field. `formState.publicationStatus`/`ArticleUpsertPayload.publicationStatus` are left wired through `articleFormTypes.ts` unchanged (loaded from the existing article and round-tripped on save) since no UI now edits it. Also removed the stray "Write payloads convert `parent` to IRI automatically" sentence from the form's helper text. Removed the "Deleted" option from the form's `Status` dropdown (`articleStatusOptions`) — deletion stays a dedicated soft-delete action, not a status the form sets directly; the grid's `Status` filter still includes `Deleted` for viewing already-deleted records. Verified live: no "Publication Status" field or that sentence appear on the create/edit form, `tsc -b`/lint/tests pass, and the form still saves and loads correctly.

21. Show a loading modal/spinner on the public site while data is in flight, instead of a flashing/incomplete layout. (Done)
Description: on first load the navbar/sidebar/footer briefly rendered with empty menus before `PublicLayout`'s menu fetch resolved, and `ContentPage` showed a bare "Loading…" text card while fetching the article — both visible as a layout that "breaks"/shifts once data arrives.
Status: added a shared `LoadingModal` (`src/public/components/LoadingModal.tsx`, styled via new `.public-loading-*` classes in `public.css`, mirroring the admin `SavingModal` pattern but public-only per the app boundary). `PublicLayout.tsx` tracks `menusLoading` and shows the modal (blocking backdrop) until the initial menu fetch settles; `ContentPage.tsx` shows it instead of the old inline "Loading…" card while the article/images fetch is in flight. Verified live with throttled network: modal appears on both initial home load and content-page navigation and clears once data is ready, with no console errors.

22. Make the public loading modal configurable via settings. (Done)
Description: whether the loading modal/spinner is shown should be controlled by a settings field rather than always on.
Status: added `showPageLoadingModal: boolean` to `settings.json`/`settings.ts` (`getShowPageLoadingModal()`), default `true`. `PublicLayout.tsx` and `ContentPage.tsx` now gate `LoadingModal` on this setting. Verified live: with the setting `true` (default) the modal appears during loading; with it set to `false` the modal never appears; restored to `true` afterward.

22. Render `showPreviewOnHome` articles as standard preview blocks above the home page's H1. (Done)
Description: articles with `showPreviewOnHome=true` render as a standard preview card (clickable main image on the left if present, then a clickable title, preview text, and a "more ..." link on the right) above the `<h1>`. Non-`section` articles (`page`/`external_url`) stack one per row, capped at a settings-configured limit. `section` articles are never capped at the top level — each renders its own title as a link, followed by its direct first-level children (regardless of the children's own `showPreviewOnHome` flag) as standard preview cards, 3 per row, capped at a separate settings-configured limit. Every link/image carries a `title`/`alt` attribute equal to the article's title.
Status: added `showPreviewOnHome` to `PublicArticleRecord`; added `homePreviewPageLimit` (default `5`) and `homePreviewSectionChildrenLimit` (default `6` — no explicit default was specified in the request, chosen as two full rows of the required 3-per-row grid) to `settings.json`/`settings.ts`. Added `buildHomePreviewItems` to `publicMenuHelpers.ts` (exported `resolveArticleId`/`resolveParentId` to support it) and `pickPreviewImagePath` to `publicArticleImagesApi.ts` (prefers the `isMain` image, smallest available variant). New shared `StandardPreviewCard`/`PreviewLink` components in `src/public/components/StandardPreviewCard.tsx` handle the image/title/preview/"more ..." layout and the internal-vs-`external_url` link distinction (reused from the existing menu pattern). `HomePage.tsx` fetches published articles + per-item main images and renders the list, reusing the existing `LoadingModal`/`showPageLoadingModal` setting while data loads. Verified live end-to-end with a real backend-created section (4 children) and a standalone page (both `showPreviewOnHome=true`, one with a real uploaded main image): correct hrefs, `title`/`alt` attributes, 3-per-row child grid, and DOM ordering above `<h1>` all confirmed via headless Chrome; test articles/images cleaned up afterward (images hard-deleted, articles soft-deleted).

23. Give `section`-type content pages a dedicated layout: title, preview, paginated children list, then content. (Done)
Description: when a content page's article resolves to `type=section`, render `h1` → `preview` text → a list of the section's direct first-level children (as `StandardPreviewCard`s) → a cursor-pagination "Load more" button → the `content` text. Non-`section` pages keep the original `h1` → `content` layout unchanged.
Status: added `getArticleChildren(parentId, cursorPath?)` and the pure `buildArticleChildrenPath` to `publicArticlesApi.ts` — fetches one `parentId`-filtered, `order[id]=desc` cursor page at a time (does not auto-follow `view.next`, unlike `getPublishedArticles`), for manual "Load more" pagination. `ContentPage.tsx` loads the first page of children (plus each child's main preview image) whenever the resolved article is a `section`, renders them with the existing `StandardPreviewCard`, and appends further pages on "Load more" clicks, same cursor-pagination contract (and same "stop when a page comes back empty" guard) as the rest of the app. Verified live against a real backend section with 12 children (one with an uploaded main image): correct `h1`/preview/children/button/content order, correct image `src`/`alt` and link `title` attributes, and — since this backend's collection endpoint currently always includes a trailing `view.next` that resolves to zero further items — confirmed clicking "Load more" in that case adds nothing and the button then correctly disappears, with no duplicate items or errors. Test data cleaned up afterward.

24. Make `itemsPerPage` explicit and configurable for `/api/articles` and `/api/article_images`, add a config-driven cursor toggle for the article image gallery, and hide "load more" buttons when a page returns fewer records than the limit. (Done)
Description: send an explicit `itemsPerPage` (default `10`, separate settings per resource) on every `/api/articles` and `/api/article_images` collection request instead of relying on the backend default. Add a `useArticleImagesCursorPagination` setting (default `false`) that switches the per-article gallery fetch (both admin `ArticleEditorPage` and public `ContentPage`) from the current single-shot `order[position]=asc` request to a full internal `order[id]=desc` + `id[lt]` cursor loop when enabled (gallery display order becomes id-desc while on). In both the admin articles grid and the public section-children "Load more" button, stop showing the button at all once a fetched page returns fewer records than `itemsPerPage`, even if `view.next` is still present.
Status: implemented per `tasks/pagination-itemsperpage-and-gallery-cursor-spec.md`. Verified `tsc`/lint/tests pass (updated `article-api-helpers.test.ts`/`public-articles-api.test.ts` for the new `itemsPerPage` param); verified live end-to-end in a headless browser against the real backend that the "load more" button correctly hides when a page returns fewer records than the limit and shows when it returns a full page with a valid `view.next` — a report of the button seemingly missing at `articlesItemsPerPage=3` turned out to be a cropped screenshot, not a code bug.

25. Implement public site free-text search, with the matched word highlighted inline in results. (Done)
Description: a "Go" button next to the search field should take the user to a dedicated results page backed by the backend's `search` filter (`GET /api/articles?search=...`, OR-matching `title`/`preview`/`content`), showing a result count and standard cursor pagination. The matched word/phrase itself should be visually called out in each result so it's clear where the match is — first as a "found in <field>" badge, later reworked (per a live UI report) into an inline badge wrapping the matched word right where it appears in the result's own title/text.
Status: implemented per `tasks/frontend-recommendations-article-search.md` — new `/search?q=...` route → `SearchPage.tsx`; `buildArticleSearchPath`/`searchArticles` in `publicArticlesApi.ts`; `findSearchMatchFields`/`escapeHtml`/`highlightSearchMatch` in `publicMenuHelpers.ts`; `StandardPreviewCard.tsx` gained `titleHtml` for inline-highlighted titles. Fixed a live bug where a missing `totalItems` on the backend's anonymous response caused "No results" to show despite real results (count now falls back to loaded-results length). Verified `tsc`/lint/89 tests and live end-to-end (submit → results with inline highlight → no-results / empty-query states) against the real backend.

26. Add config-driven static (non-CMS) links to the three public menus. (Done)
Description: `settings.json` should support a `staticMenuLinks` array grouped by `position` (`top_menu`/`vertical_menu`/`footer`, one group per existing CMS-driven menu position), each with a flat `{ title, url }` item list, appended to the end of that menu's CMS-built items and rendered as plain external-style links (never SPA `<Link>` navigation, since URLs like `/sitemap.xml` or a bare email address aren't app routes).
Status: added `staticMenuLinks`/`getStaticMenuLinks` to `settings.json`/`settings.ts` and `buildStaticMenuNodes` to `publicMenuHelpers.ts`; wired into `PublicLayout.tsx` (all three CMS-built menu arrays) and separately into `PublicSidebarAccordionMenu.tsx` (the alternate vertical-menu mode, which bypasses `PublicLayout`'s merged array entirely). Seeded with the spec's own example (`Sitemap` under `top_menu`, `Email` under `footer`). Verified `tsc`/lint/89 tests pass; live browser verification pending.

27. Migrate nearly all of the static `settings.json` to the backend's `GET /api/site_settings`. (Done)
Description: backend ended up exposing 8 groups, not just the originally-discussed 3 — `seo`, `footer`, `urls` (`isPageShortUrl`/`isSectionShortUrl`; the old `pages` URL-prefix field is confirmed removed from the response), `general` (`siteName`/`homeTitle`/`logoUrl`), `menu` (`verticalMenuType`, currently sent as `"tree"` — normalized to `"all"` on the frontend, with a rename ask sent to backend), `ui` (`showPageLoadingModal`/`showPagePreview`), `home` (`homePreviewPageLimit`/`homePreviewSectionChildrenLimit`), and `pagination` (`articlesItemsPerPage`/`articleImagesItemsPerPage`/`useArticleImagesCursorPagination`). Fetch all 8 in one call once at app bootstrap in both `admin` and `public`, before the router mounts. Existing getters get repointed to the new backend-fed cache without changing their signatures, so no other call site needs to change. `settings.json` shrinks down to just `imagePresets`/`staticMenuLinks` (no backend equivalent, stay local). On fetch/parse failure (including a missing/malformed group), the entire app shows a blocking error screen instead of the normal UI — no fallback to stale/local defaults, since several of these fields are load-bearing for basic rendering (every link `buildArticleHref` builds, pagination sizes, etc.) and have no sensible "empty" value to degrade to.
Status: implemented per `tasks/site-settings-migration-spec.md`; backend-facing decisions (URL-prefix conflict, `seo` field meaning, `verticalMenuType` naming mismatch) in `tasks/backend-recommendations-site-settings.md`. Added `src/shared/config/siteSettingsApi.ts` (fetch + per-field defensive parsing) and `siteSettings.ts` (in-memory cache, `loadSiteSettings()`, one getter per moved field); `settings.ts`/`settings.json` now hold only `imagePresets`/`staticMenuLinks`. `PublicApp.tsx`/`AdminApp.tsx` gate their router behind the load (spinner while loading, blocking error screen on failure). Verified `tsc`/lint/89 tests pass, and live end-to-end against the real backend in both apps: public site renders `siteName`/`homeTitle`/SEO meta/`verticalMenuType` (`"tree"` correctly normalized to `"all"`) from the live endpoint with no console errors; admin grid's `itemsPerPage=50` confirmed to come from the backend's `pagination.articlesItemsPerPage` (previously a local default of 3).

## Open Questions

1. Confirm deployment strategy.
Description: decide whether `admin` and `public` are shipped as one artifact with separate paths or as two independent artifacts.

2. Confirm admin hosting model.
Description: decide whether admin will eventually use a dedicated domain/subdomain or remain path-based.

3. Confirm backend auth contract.
Description: identify whether admin login returns `JWT`, cookie session, or another token/session format.

4. Confirm the first CRUD resource.
Description: choose the first entity that will serve as the baseline implementation for admin patterns.

5. Confirm whether the admin article list also needs a separate business-order mode by `position`.
Description: cursor pagination is canonical for the general list, but drag/drop or sibling-order management may still need a distinct `position`-ordered flow.

6. Confirm the backend contract for persisting the article image gallery. (Resolved)
Description: `Article` has no media field and there is no `Media`/`ArticleImage` resource in `docs.jsonld` yet; the gallery in the article editor is local-only until this is resolved. See `tasks/backend-recommendations-media-uploader.md` for the proposed resource shape, endpoints, and base64-vs-multipart transport decision.
Resolution: backend implemented `ArticleImage` (`/api/article_images`) and confirmed the exact field contract in `tasks/answeres.md`; wiring plan in `tasks/article-gallery-persistence-spec.md`.
