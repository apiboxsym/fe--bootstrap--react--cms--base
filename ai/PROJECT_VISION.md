# PROJECT_VISION.md

## Product Intent

The repository is intended for a frontend CMS application that integrates with the `CMS API`.

The product should remain intentionally simple:

- a lightweight Bootstrap-based website
- a clear frontend-only responsibility boundary
- predictable integration with external API services
- low friction for local development and deployment

## Main Goals

- Build a frontend application using `Vite`, `React`, `TypeScript`, and `Bootstrap`.
- Integrate frontend requests with the `CMS API`.
- Keep developer onboarding fast and predictable.
- Support the same application lifecycle in local CLI, Docker, Docker Compose, and Kubernetes environments.

## Non-Goals

Unless explicitly required, Codex should avoid:

- introducing backend logic into this repository
- introducing heavy frontend frameworks on top of React
- adding complex state-management libraries too early
- adding infrastructure that is not justified by current project scope
- optimizing for theoretical scale before the core app works

## Product Quality Expectations

Codex should optimize for:

- clarity over cleverness
- simple operational model
- stable local startup
- explicit configuration
- easy debugging
- maintainable API integration boundaries

## Working Assumptions

Until implementation proves otherwise, assume:

- the frontend is the primary artifact of this repository
- `CMS API` connectivity is external and environment-driven
- secrets must not be stored in source control
- project setup should be reproducible from a clean machine

## Definition Of A Good Change

A change is considered good when it:

- moves the frontend toward a usable working baseline
- does not weaken run modes already supported
- keeps documentation aligned with behavior
- reduces ambiguity for the next developer or agent

## Documentation Intent

Codex should treat this document as the strategic intent, not as the source of low-level rules.
For implementation constraints, use `REQUIREMENTS.md`, `ARCHITECTURE.md`, and `DEVELOPMENT_RULES.md`.
