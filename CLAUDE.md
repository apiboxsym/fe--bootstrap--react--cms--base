# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## AI documentation (read first)

Canonical, priority-ordered instructions live in `docs/ai/`:

1. `docs/ai/REQUIREMENTS.md` — mandatory stack, run modes, env vars
2. `docs/ai/ARCHITECTURE.md` — layering and folder conventions
3. `docs/ai/DEVELOPMENT_RULES.md` — implementation rules
4. `docs/ai/ROADMAP.md` — delivery sequence
5. `docs/ai/PROJECT_VISION.md` — product intent

Two more apply to specific workflows:

- `docs/ai/ADMIN_CRUD_STANDARD.md` — the full spec for admin CRUD resources: routes, cursor pagination, shared grid/mutation patterns, relation `select`/`multiselect` modes, embedded accordion subgrids, feedback messages. Read this before touching any admin list/form/relation screen — it is long and detailed, do not reinvent what it already specifies.
- `docs/ai/API_PLATFORM_RESOURCE_WORKFLOW.md` — only when asked to generate a resource via the API Platform client generator. Requires asking clarifying questions and getting explicit confirmation (e.g. "да") before generating anything; do not generate on the first ask.

When these conflict with anything below, the `docs/ai/` docs win.

Before changing any admin API client/route/relation logic, verify the current backend contract at `http://127.0.0.1:8000/api/docs.jsonld` — this is a repeated requirement across the `docs/ai/` docs, not optional.

Do not read `/tasks` unless explicitly asked to.

## Commands

```bash
npm install
npm run dev          # public app dev server (alias of dev:public)
npm run dev:admin    # admin app dev server
npm run build        # builds both public and admin
npm run build:public
npm run build:admin
npm run preview:public
npm run preview:admin
npm run lint         # oxlint
npm test             # node --experimental-strip-types --test tests/**/*.test.ts
```

To run a single test file: `node --experimental-strip-types --test tests/article-api-helpers.test.ts`

There is no framework-level test runner (Vitest/Jest) — tests are plain Node `test`/`assert` files under `tests/`, run directly against `.ts` sources via `--experimental-strip-types`.

## Architecture

This is **two separate frontend apps in one repo**, not one app with two areas:

```
src/
  shared/   # config, HTTP client, shared types — the only thing both apps may import
  admin/    # authenticated admin app (own entry, own router, own auth)
  public/   # public website app (own entry, own router)
```

Hard boundary: `admin` and `public` must never import from each other; both may import from `shared` only. Enforce this when adding code — don't reach across.

Two separate Vite entrypoints/builds, selected by `--mode`:
- `index.html` → public build → `dist/public`
- `admin.html` → admin build → `dist/admin`

`vite.config.ts` switches `build.rollupOptions.input`/`outDir` based on `mode`. Path aliases `@shared`, `@admin`, `@public` map to the three `src/*` folders (mirrored in `tsconfig.app.json`).

### Config (`src/shared/config/env.ts`)

`getAppEnv()` reads `VITE_*` vars and derives fallbacks:
- `apiBaseUrl` from `VITE_CMS_API_BASE_URL`
- `backendBaseUrl`: explicit `VITE_BACKEND_BASE_URL`, else derived from the API base URL's origin, else (on `localhost`/`127.0.0.1`) `http://<host>:VITE_BACKEND_PORT` (default port `8000`), else `window.location.origin`
- admin auth is `bearer` or `cookie` via `VITE_ADMIN_AUTH_MODE`; admin login/session paths default to `/admin/login` and `/admin/me` and live **outside** `/api`

### HTTP client (`src/shared/api/httpClient.ts`)

`createHttpClient(baseUrl)` returns a `request<T>(path, options)` function. It joins URLs (handling absolute paths that already contain the base's pathname), sets JSON `Content-Type` automatically, attaches `Authorization: Bearer` when `options.token` is given, and throws `HttpError` (with parsed body) on non-OK responses. Every API module (`adminAuthApi`, `articlesApi`, etc.) builds its own client instance via this factory rather than sharing a singleton — check the base URL each one is constructed with (API base vs backend base).

### Admin app

- `src/admin/routes/AdminRouter.tsx` — route tree; resource editor routes are lazy-loaded (see `ArticleEditorPage`) to keep heavy deps (e.g. `tiptap`) out of the initial admin bundle.
- `src/admin/components/AdminRoute.tsx` — route guard wrapping protected routes.
- `src/admin/auth/` — `adminAuthApi.ts` (login/session calls), `AdminAuthContext.tsx` + `useAdminAuth.ts` (auth state), `adminSessionStore.ts` (token persistence).
- `src/admin/features/<resource>/` — resource-specific API client + helpers + types (e.g. `articlesApi.ts`, `articlesApiHelpers.ts`, `articleFormTypes.ts`, `articlesGridRoute.ts`, `articlesGridStorage.ts`). `articlesApiHelpers.ts` centralizes URL/path building and write-payload normalization so it can be unit tested independently of network code.
- `src/admin/pages/` — route-level page components (`ArticlesPage`, `ArticleEditorPage`, `DashboardPage`, `LoginPage`, `ResourcesPage`).

**`articles` is the reference CRUD implementation** — cursor pagination via Hydra `view.next`/`order[id]=desc`, a separate `order[position]=asc` business-order mode with `move up`/`move down` (`POST /articles/{id}/move`), section-aware breadcrumb navigation via `parentChain`, soft delete/restore via `status`/`deletedAt`, and `tiptap` rich-text fields. New admin CRUD resources should follow this pattern and `docs/ai/ADMIN_CRUD_STANDARD.md`, not copy article-specific quirks that are resource-local (e.g. `move`, `parentChain` are article-only concepts).

### Public app

`src/public/` mirrors the same shell/router/pages structure but has no auth. It's currently a minimal skeleton (`HomePage`, `PublicLayout`) — kept SSR-ready per `ai/ROADMAP.md` but SSR is not implemented.

## Current state / open work

See `TODO.md` for the live task list and open questions (e.g. deployment artifact strategy, admin hosting model). See `CHANGELOG.md` for what has actually landed — when adding entries, prefix with a timestamp in `YYYY-MM-DD HH:MM TZ` format per `docs/ai/DEVELOPMENT_RULES.md`.
