# CMS Frontend Workspace

This repository contains two isolated frontend applications built with `Vite`, `React`, `TypeScript`, and `Bootstrap`:

- `public`: website and content pages
- `admin`: authenticated internal application

Both applications consume the same `CMS API`, but only `admin` owns authentication logic.

## Architecture

```text
src/
  shared/   # config, transport, shared types, generic utilities
  admin/    # authenticated admin application
  public/   # public website application
```

Boundary rules:

- `admin` may import from `shared`
- `public` may import from `shared`
- `admin` must not import from `public`
- `public` must not import from `admin`

## Environment Variables

Create an `.env.local` file when needed.

Required:

- `VITE_CMS_API_BASE_URL`: base URL of the CMS API

Optional:

- `VITE_BACKEND_BASE_URL`: backend origin for non-API routes such as admin auth
- `VITE_BACKEND_PORT`: backend port used for local fallback on `localhost` or `127.0.0.1`

Optional admin variables:

- `VITE_ADMIN_LOGIN_PATH`: login endpoint path or absolute URL
- `VITE_ADMIN_SESSION_PATH`: session verification endpoint path or absolute URL
- `VITE_ADMIN_AUTH_MODE`: `bearer` or `cookie`

Admin auth notes:

- current backend contract uses `POST /admin/login` and `GET /admin/me`
- admin auth routes are outside `/api`
- login request body is `{ "email": string, "password": string }`
- bearer mode accepts `token`, `access_token`, or `jwt` keys from the login response JSON
- if `VITE_BACKEND_BASE_URL` is omitted, the app derives backend origin from `VITE_CMS_API_BASE_URL`
- if both variables are omitted in local development on `localhost` or `127.0.0.1`, auth falls back to `VITE_BACKEND_PORT`
- default `VITE_BACKEND_PORT` is `8000`
- in non-local environments without explicit variables, auth falls back to `window.location.origin`
- default admin auth paths are `/admin/login` and `/admin/me`

## Commands

```bash
npm install
npm run dev
npm run dev:admin
npm run build
npm run build:public
npm run build:admin
npm run lint
npm test
```

## Testing

Two separate test layers:

### Unit tests (`tests/`)

```bash
npm test
```

Plain Node `test`/`assert` files (`node --experimental-strip-types --test tests/**/*.test.ts`) — no framework, no browser. They only exercise pure logic (URL builders, payload validators, form-state helpers, etc.), not React rendering.

Run a single file:

```bash
node --experimental-strip-types --test tests/article-api-helpers.test.ts
```

### E2E tests (`tests-e2e/`, Playwright)

```bash
npm run test:e2e          # headless
npm run test:e2e:ui       # interactive, time-travel debugging
npm run test:e2e:headed   # visible browser window
```

Real-browser smoke tests against the actual dev servers. `playwright.config.ts` starts `dev:public`/`dev:admin` automatically if they aren't already running.

Requirements before running:

- the backend (`http://127.0.0.1:8000` by default) must already be running — Playwright does **not** start it, and the tests read real data from it rather than a fixture database
- run once: `npx playwright install chromium`

Admin tests bypass the login screen (no real admin credentials are assumed) via `tests-e2e/helpers/adminAuth.ts` — this only fakes the session, so backend **reads** work for real but a test asserting on a **write** needs its own mocked response. Tests that depend on specific seed content look it up by slug (`tests-e2e/helpers/seedData.ts`) and skip themselves with a clear message if that content isn't present, rather than failing.

### Full write-path E2E tests (`tests-e2e-full/`, Playwright)

```bash
npm run test:e2e:full          # headless
npm run test:e2e:full:ui       # interactive, time-travel debugging
npm run test:e2e:full:headed   # visible browser window
```

A second, heavier Playwright track for real write round-trips, kept separate from the dev-pointed smoke suite above. `playwright.full.config.ts` starts its own isolated stack: the backend in `APP_ENV=test` (`apiboxsym_test` DB) on port 8001, plus `public`/`admin` dev servers on ports 5175/5176 pointed at it — nothing here touches the shared `dev` database or its port.

Requirements before running:

- the sibling backend repo must exist as a sibling directory: `../apiboxsym--be-monolit-cms`, with `apiboxsym_test` already created once (`php bin/console doctrine:database:create --env=test`) and JWT keys present (shared with `dev`)
- `php` (used to launch the backend via its built-in server) must be on `PATH`
- run once: `npx playwright install chromium`

Before every run, `tests-e2e-full/globalSetup.ts` drops, recreates, and migrates `apiboxsym_test` from scratch (always scoped to `--env=test`, never `dev`) — the migrations themselves seed the one `site_settings` record (`title: "site"`) both apps require to boot, so `globalSetup` only sanity-checks it's there rather than creating it again (the entity's `title` is unique). This gives every run a guaranteed-clean, real backend-processed slate — no Alice fixtures, so hierarchy fields (`parentChain`/`level`/`isRoot`) are always correctly computed by `ArticleHierarchyRecalculator`, unlike a fixture-based seed would produce.

Tests log in for real per-file via `tests-e2e-full/helpers/adminLogin.ts` rather than sharing one token for the whole run — the JWT is short-lived (~1hr, Lexik's default). Specs create whatever articles/settings they need directly through the real API or UI; there is no shared fixture dataset to keep in sync.

## Current Scope

Implemented now:

- dual entrypoints and dual build flows
- isolated `admin` and `public` app shells
- shared runtime config and HTTP client
- admin auth boundary with guarded routes

Still open:

- first CRUD resource selection and implementation
- SSR for `public`
