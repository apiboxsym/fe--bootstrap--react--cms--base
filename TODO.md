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

## Open Questions

1. Confirm deployment strategy.
Description: decide whether `admin` and `public` are shipped as one artifact with separate paths or as two independent artifacts.

2. Confirm admin hosting model.
Description: decide whether admin will eventually use a dedicated domain/subdomain or remain path-based.

3. Confirm backend auth contract.
Description: identify whether admin login returns `JWT`, cookie session, or another token/session format.

4. Confirm the first CRUD resource.
Description: choose the first entity that will serve as the baseline implementation for admin patterns.
