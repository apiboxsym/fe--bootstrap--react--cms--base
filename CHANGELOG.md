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
