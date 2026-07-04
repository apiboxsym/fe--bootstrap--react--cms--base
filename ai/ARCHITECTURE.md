# ARCHITECTURE.md

## Architecture Goal

The repository should evolve into a frontend-only application with clean boundaries between UI, configuration, and API access.

## Target Structure

Preferred high-level structure:

- `src/` for application code
- `public/` for static assets
- `docs/` for project documentation
- `docs/ai/` for AI-agent operating context
- `docker/` for Docker-related files when not kept in the root
- `k8s/` or `deploy/k8s/` for Kubernetes manifests

If implementation chooses another layout, it must remain simple, predictable, and documented.

## Frontend Layering

The frontend should be organized into clear layers:

- UI components
- page or feature composition
- API or transport clients
- configuration access
- shared types

Codex should avoid mixing all responsibilities inside React components.

## API Integration Boundary

Integration with the `CMS API` should follow these rules:

- UI components must not embed transport details directly
- API base URL must come from environment configuration
- request and response shapes should be typed
- error handling should be centralized where practical

Preferred direction:

- `src/config/` for runtime config access
- `src/api/` or `src/services/` for transport logic
- `src/hooks/` for shared stateful frontend behavior such as admin grid and mutation controllers
- `src/components/admin/` for shared admin list and toolbar primitives
- `src/types/` for shared TypeScript models
- `src/test/helpers/` for reusable frontend test builders

For admin relation assignment flows, prefer one shared route-driven selection runtime over resource-specific modal implementations.

That runtime should:

- reuse the same resource list pages in `browse`, `select`, and `multiselect` modes
- derive relation payload rules from API Platform documentation instead of hardcoding per-resource contracts in page components
- keep workflow context in the frontend route as the canonical source so direct loads and new-tab opens remain stable
- keep only supplemental navigation state in browser storage

These paths are conventions, not strict requirements, but the separation is mandatory.

## Configuration Model

Configuration should be:

- environment-driven
- explicit
- easy to discover
- consistent across local, Docker, Compose, and Kubernetes execution

Codex should not introduce hidden configuration sources without a strong reason.

## Infrastructure Layout

Preferred deployment artifact layout:

- root `Dockerfile` for the main image
- root `compose.yaml` for local orchestration
- `k8s/base` for common Kubernetes objects
- `k8s/overlays/dev` and `k8s/overlays/prod` when environment overlays are needed

Do not create infrastructure variants that duplicate each other without clear operational value.

## Simplicity Constraints

Codex should prefer:

- straightforward file structure
- minimal dependencies
- Bootstrap-native styling patterns
- small composable modules
- shared admin primitives before copying CRUD behavior between resources

Codex should avoid:

- overengineering folder hierarchies
- introducing multiple competing configuration systems
- premature microfrontend or plugin architectures
- speculative abstractions not demanded by actual code

## Documentation Coupling

Architecture is not complete unless these remain aligned:

- code structure
- runtime configuration
- infrastructure manifests
- setup documentation

If architecture changes, Codex must update the relevant docs in the same task whenever feasible.
