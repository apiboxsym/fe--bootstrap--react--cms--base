# DEVELOPMENT_RULES.md

## Core Rule

Codex must optimize for correctness, predictability, and low ambiguity.

## Implementation Rules

- Preserve the frontend-only scope unless the task explicitly expands it.
- Keep the stack aligned with `Vite + React + TypeScript + Bootstrap`.
- Prefer simple and obvious code over flexible but unnecessary abstractions.
- Keep API logic out of presentation components.
- Keep environment-dependent values configurable.
- Add or update documentation together with code and infrastructure.

## Decision Rules

When several valid implementation options exist, prefer the one that:

1. reduces hidden complexity
2. improves local developer workflow
3. keeps deployment paths aligned
4. is easier to understand by the next agent

## File And Change Discipline

- Keep changes scoped to the task.
- Do not invent files or layers without a concrete need.
- Do not leave placeholders that look implemented but are not usable.
- Do not document unsupported run modes as if they already work.
- Do not claim Kubernetes, Docker, or Compose support without the corresponding files.

## Documentation Rules

Codex should keep documentation precise:

- describe what exists now
- separate planned behavior from implemented behavior
- include exact commands where known
- update outdated instructions instead of adding conflicting ones
- when updating `CHANGELOG.md`, include the date and time for the change entry
- use an explicit timestamp format in `CHANGELOG.md`, for example `YYYY-MM-DD HH:MM TZ`

## Frontend Rules

- Prefer Bootstrap components and utility classes before adding custom UI systems.
- Keep React components focused on rendering and interaction.
- Move data fetching and request shaping into dedicated modules.
- Use TypeScript types for API contracts whenever possible.
- Avoid introducing global state libraries until actual state complexity requires them.

## Configuration Rules

- Prefer environment variables over hardcoded endpoints.
- Keep variable names consistent across Vite, Docker, Compose, and Kubernetes files.
- Document every required variable where the project is started or deployed.

## Infrastructure Rules

- Start with the simplest working setup.
- Keep local CLI workflow as the primary developer path.
- Add Docker as packaging and runnable environment support.
- Add Compose for local orchestration only when it provides concrete value.
- Add Kubernetes manifests in a deployment-friendly structure, not as an afterthought.

## Verification Rules

Before considering a task complete, Codex should verify as much as feasible:

- files exist where documentation says they exist
- commands in docs match the chosen tooling
- environment variable names are consistent
- run mode documentation matches actual project files

## Failure Prevention Rules

To reduce mistakes, Codex should:

- avoid making unstated assumptions about API contract details
- avoid mixing planned setup with implemented setup
- avoid adding dependencies without a clear reason
- avoid silent architecture drift from the documented stack
