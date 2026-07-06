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
