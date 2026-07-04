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
```

## Current Scope

Implemented now:

- dual entrypoints and dual build flows
- isolated `admin` and `public` app shells
- shared runtime config and HTTP client
- admin auth boundary with guarded routes

Still open:

- first CRUD resource selection and implementation
- SSR for `public`
