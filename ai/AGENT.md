# AGENT.md

## Purpose

This directory contains the canonical instructions for Codex and other AI agents working in this repository.

Read this file first. Then use the linked documents by topic.

## Document Map

- `PROJECT_VISION.md` describes product intent, scope, and delivery goals.
- `REQUIREMENTS.md` defines mandatory technical and operational requirements.
- `ARCHITECTURE.md` defines the target structure and architectural constraints.
- `DEVELOPMENT_RULES.md` defines implementation rules for Codex.
- `ADMIN_CRUD_STANDARD.md` defines shared frontend CRUD behavior for admin resources, including cursor grids and relation-selection modes.
- `ROADMAP.md` defines the preferred delivery sequence.

## Agent Workflow

Before making changes, Codex should:

1. Read `AGENT.md`.
2. Read the document most relevant to the current task.
3. Prefer requirements and architecture over convenience.
4. Keep code, infra, and docs consistent with each other.
5. Update the relevant document if implementation decisions change.

## Priority Order

If instructions conflict, follow this order:

1. `REQUIREMENTS.md`
2. `ARCHITECTURE.md`
3. `DEVELOPMENT_RULES.md`
4. `ROADMAP.md`
5. `PROJECT_VISION.md`

## Notes

This repository is planned as a frontend project with API integration to the `CMS API`.
The baseline stack is `Vite + React + TypeScript + Bootstrap`.
