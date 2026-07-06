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
