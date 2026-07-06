# ROADMAP.md

## Delivery Principle

Codex should implement the project in the smallest useful slices while preserving documentation accuracy.

## Preferred Sequence

1. Establish the frontend baseline with `Vite + React + TypeScript + Bootstrap`.
2. Make local CLI development work from a clean environment.
3. Introduce environment-based configuration for `CMS API` integration.
4. Add Docker support.
5. Add Docker Compose support if local orchestration is needed.
6. Revisit Kubernetes only if it becomes part of active scope again.
7. Keep `README.md` and `docs/ai/*` synchronized with each step.

## Milestone Intent

### Milestone 1: Frontend Bootstrap

Target outcome:

- runnable frontend skeleton
- basic page structure
- Bootstrap wired into the app

### Milestone 2: Local Developer Experience

Target outcome:

- documented install and startup commands
- reliable local `npm run dev`
- build and lint commands defined

### Milestone 3: CMS API Integration Baseline

Target outcome:

- environment-driven API configuration
- typed API access layer
- basic request flow separated from UI

### Milestone 4: Containerization

Target outcome:

- working `Dockerfile`
- documented image build and run flow

### Milestone 5: Local Orchestration

Target outcome:

- working `compose.yaml`
- documented Compose-based startup

### Milestone 6: Kubernetes Delivery

Target outcome:

- committed manifests or chart
- configurable deployment settings
- documented deployment flow

This milestone is currently deferred.

### Milestone 7: User Related Resources

Target outcome:

- `roles`, `groups`, and `permissions` exist as standalone admin CRUD resources
- `users` can open relation assignment flows for `roles` and `groups` through shared selection-mode routes
- user permission visibility is handled as documented derived data instead of by guessing a writable contract

Preferred order inside this milestone:

1. `roles`
2. `groups`
3. `permissions`
4. relation entry points from `users`

Do not start with user-local custom relation screens if the standalone related resource does not exist yet.

## Roadmap Rules For Codex

- Do not skip local development support in favor of deployment work.
- Do not add Compose first if Docker and local CLI flows are undefined.
- Do not reintroduce Kubernetes work unless the scope explicitly changes.
- Keep each milestone independently understandable in documentation.

## Completion Standard

A roadmap step is complete only when:

- the required files exist
- the docs reference the real files and commands
- the next developer can understand how to use the result
