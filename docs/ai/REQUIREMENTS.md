# REQUIREMENTS.md

## Mandatory Stack

The project must use:

- `Vite`
- `React`
- `TypeScript`
- `Bootstrap`

Any deviation must be explicitly documented and justified.

## Functional Requirements

- The frontend must be able to communicate with the `CMS API`.
- API endpoints must be configurable.
- Runtime behavior must depend on environment configuration instead of hardcoded values.
- Frontend code must remain separable from API transport details.

## Operational Requirements

The current implementation scope must support these run modes:

1. local development from the command line
2. Docker
3. Docker Compose

Each supported run mode must have working documentation and committed configuration files when implemented.

Kubernetes is currently deferred by explicit project decision.
It should not be treated as a supported run mode until the scope is reopened.

## Local Development Requirements

Local development must support:

- dependency installation from the terminal
- local Vite dev server startup
- frontend work without mandatory Docker usage

Expected commands:

```bash
npm install
npm run dev
npm run build
npm run preview
npm run lint
```

If package manager choice changes, documentation must be updated everywhere consistently.

## Docker Requirements

Docker support should include:

- a committed `Dockerfile`
- explicit application port exposure
- reproducible image build
- clear development or production intent

If separate Docker flows are needed, document them as distinct scenarios.

## Docker Compose Requirements

Docker Compose support should include:

- a committed `compose.yaml` or `docker-compose.yml`
- at least one frontend service
- only the services actually required for the current implementation

If Compose is intended for development:

- source mounting should be explicit
- hot reload behavior should be documented

## Kubernetes Requirements

Kubernetes is not part of the active implementation scope right now.

If the scope is reactivated later, Kubernetes support should include:

- committed manifests or Helm chart definitions
- environment-driven configuration
- secret references instead of committed secrets
- at minimum `Deployment` and `Service`

Add `Ingress`, `ConfigMap`, `Secret` references, or overlays only when needed by actual deployment flow.

## Configuration Requirements

Configuration must be externalized through environment variables.

Likely variables include:

- `VITE_API_BASE_URL`
- `VITE_CMS_API_BASE_URL`
- `VITE_APP_ENV`

The exact variable set must reflect the real implementation and remain documented.

## Security Requirements

- Do not commit secrets, credentials, or tokens.
- Do not hardcode environment-specific URLs unless they are safe defaults.
- Keep integration configuration overrideable per environment.

## Documentation Requirements

The repository must eventually contain:

- root `README.md`
- `docs/ai/AGENT.md`
- `docs/ai/API_PLATFORM_RESOURCE_WORKFLOW.md`
- `docs/ai/ADMIN_CRUD_STANDARD.md`
- environment variable documentation
- run instructions for local CLI, Docker, and Docker Compose

Document Kubernetes only when it becomes an active supported mode again.

When behavior changes, update documentation in the same change.

For tasks related to creating a resource through the `API Platform client generator`, follow `docs/ai/API_PLATFORM_RESOURCE_WORKFLOW.md`.

For all future admin CRUD resources, follow `docs/ai/ADMIN_CRUD_STANDARD.md`.

When an admin collection resource exposes API Platform cursor pagination, frontend list pages must follow the cursor pagination rules from `docs/ai/ADMIN_CRUD_STANDARD.md` instead of implementing numbered offset pagination by default.

When an admin resource uses a grid or table list screen, frontend refresh behavior must follow `docs/ai/ADMIN_CRUD_STANDARD.md` instead of inventing resource-specific reload patterns.

When an admin resource needs to assign related records through another resource list, frontend selection behavior, routing, persistence, and error handling must follow the related-resource selection rules from `docs/ai/ADMIN_CRUD_STANDARD.md` instead of introducing resource-local picker flows.
When a related-resource selection contract is needed at runtime, resolve it through the shared frontend registry first, verify or derive it from `http://127.0.0.1:8000/api/docs.jsonld` second, and only then fall back to ordinary browse mode.
When the backend exposes standard ApiPlatform nested-property collection filters for related resources, frontend browse links should use those documented filter parameters instead of resource-local query aliases.
When the backend exposes standard ApiPlatform serializer-group selection through `groups[]`, shared collection clients should pass only backend-supported query parameters and should strip frontend-only routing params such as `redirect-to` before calling the API.
When a `multiselect` grid row already contains related parent ids in the collection payload, the frontend should derive `checked` state from that row data for any matching `parent-id` instead of making a separate parent preload request.
When a resource show page embeds related collections inline, the frontend should use the shared embedded related subgrid standard with accordion sections, default `relation` mode, explicit `edit` mode, and a fixed-height local feedback slot instead of inventing resource-local nested layouts.
When embedded subgrids expose inline `View`, `Create`, or `Edit`, the standard layout is a two-column side panel inside the active accordion section rather than an `iframe`-based workflow or a second nested route shell.
Selection-mode pages must keep both navigation exits visible: back to the parent workflow target and back to the ordinary grid route of the current resource.
Resource details pages opened from related-resource browse flows must also keep both exits visible: back to the parent record and back to the ordinary grid route of the current resource.

Before changing frontend API routes, clients, or relation endpoints for admin resources, verify the current backend contract against `http://127.0.0.1:8000/api/docs.jsonld`.

When updating `CHANGELOG.md`, place the current date and time before the change block title.
Use an explicit timestamp format such as `YYYY-MM-DD HH:MM TZ`.

## Quality Bar

Codex should consider work incomplete if:

- the documented run mode does not actually work
- configuration is hidden in code instead of documented
- infrastructure files are added without usage instructions
- API integration assumptions remain implicit
