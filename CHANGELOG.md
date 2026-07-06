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
