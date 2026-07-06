# API_PLATFORM_RESOURCE_WORKFLOW.md

## Purpose

This document defines the required workflow when the user asks Codex to create a resource through the `API Platform client generator` for React.

Reference source:

- https://api-platform.com/docs/create-client/react/

This local document should be used as the repository reference for future tasks so Codex does not need to revisit the external page every time.

## Scope

This workflow applies only when the user asks to create a resource using the `API Platform client generator`.

It does not apply when:

- the resource already exists fully or partially
- the task is about modifying an existing generated resource
- the task is a normal frontend change not based on generator-driven resource creation

In those cases, use the normal task workflow for the repository.

## Required Workflow

When the user says to create a resource through the `API Platform client generator`, Codex must follow this sequence:

1. Ask for the exact resource name if it was not provided clearly.
2. Analyze the existing project context and the expected generator impact.
3. Ask follow-up questions if anything is unclear.
4. If the task is clear, explicitly ask whether to proceed with creation.
5. Only perform the resource generation after receiving an explicit confirmation such as `да`.

## Clarification Rules

Before asking for final confirmation, Codex should verify at least these points when relevant:

- the exact resource name
- whether the request is really about generator-based creation
- whether the resource does not already exist
- whether there are any route, naming, or placement expectations that are still ambiguous

If the resource already exists or partially exists, this workflow must stop and the task must continue in the normal repository workflow instead.

## Execution Rule

Codex must not start generator-based creation immediately from the first user command.

Even if the user request sounds imperative, Codex must still pause before implementation and request explicit confirmation to proceed with creation.
