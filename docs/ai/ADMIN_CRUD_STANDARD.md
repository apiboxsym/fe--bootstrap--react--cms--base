# ADMIN_CRUD_STANDARD.md

## Purpose

This document defines the standard CRUD routing and admin menu rules for future admin resources in this repository.

It applies to all future CRUD resources in the admin area, including resources created through the `API Platform client generator`, unless a task explicitly defines an exception.

Before implementing or changing frontend API calls for an admin resource, verify the current resource contract in `http://127.0.0.1:8000/api/docs.jsonld`.

## Admin Resource Entry Point

Every admin CRUD resource must live under the `/admin` route namespace.

For a resource such as `users`, the root admin route must be:

- `/admin/users`

The route segment must use lowercase plural naming.

## Required CRUD Routes

Each admin CRUD resource must use explicit routes:

- `/admin/<resource>`
- `/admin/<resource>/create`
- `/admin/<resource>/:id`
- `/admin/<resource>/:id/edit`

Example for `users`:

- `/admin/users`
- `/admin/users/create`
- `/admin/users/:id`
- `/admin/users/:id/edit`

## Delete Route Rule

Delete must not use a dedicated route.

Deletion should remain an action triggered from an existing resource screen such as list, show, or edit.

If a resource uses soft deletion through a status change instead of a physical delete request, the frontend should use the update operation defined for that resource.

## Admin Menu Rule

Every admin CRUD resource must have a menu link in the admin area.

That menu link must point to the list route:

- `/admin/<resource>`

For example, the `Users` menu item must point to:

- `/admin/users`

## Menu Section Rule

Admin menu structure is section-based.

The section for a resource is not global and is not implied automatically.
The menu section must be defined separately for each resource.

## Naming Convention

For each admin CRUD resource, use these conventions:

- route segment: lowercase plural, for example `users`
- menu label: title case plural, for example `Users`
- page title base: title case plural, for example `Users`

Avoid mixing singular and plural naming for the same resource across routes, menu items, and page titles.

## Grid Selection And Delete Actions

When an admin CRUD resource uses a table or grid view, the list screen should support row selection and delete actions with these rules:

- the first grid column should contain row selection checkboxes
- the grid header should contain a select-all checkbox
- the primary toolbar near the create button should include a refresh button for reloading current grid data
- the primary toolbar near the create button should include a delete button for bulk actions
- the primary toolbar create action may use an icon-only button with a tooltip instead of visible text
- the primary toolbar refresh action may use an icon-only button with a tooltip instead of visible text
- the bulk delete button must be disabled when no rows are selected
- the bulk delete button must become enabled when at least one row is selected
- the bulk delete button must become disabled again when all selected rows are cleared
- each row should include its own delete action button after the edit button
- grid action buttons should use icons and expose the action text through a tooltip
- standard grid action icon meanings should stay consistent:
- `create` uses a plus icon
- `refresh` uses a reload or sync icon
- `view` uses an eye icon
- `edit` uses a pencil icon
- `delete` uses a trash icon
- prefer one shared icon layer in the frontend so the icon library can be swapped without editing every page
- single delete and bulk delete may share the same confirmation modal pattern

## Shared Grid Foundation

Admin list grids should not rebuild collection behavior from scratch for every resource.

Prefer these shared layers:

- one shared cursor-grid hook or controller for loading, selection, refresh, next, previous, and navigation history
- one shared cursor-collection API client layer for request shaping and fallback handling
- one shared toolbar pattern for `create`, `refresh`, and bulk `delete`
- one shared table-state row pattern for loading and empty states
- one shared error feedback pattern based on the reusable frontend feedback component

Resource pages should keep resource-specific table rows, column labels, and mutation intent, but should avoid re-implementing shared list mechanics.

## API Contract Verification Rule

Frontend API clients for admin resources must treat `http://127.0.0.1:8000/api/docs.jsonld` as the first contract verification step.

Use these rules:

- verify collection, item, create, update, delete, and relation endpoints against the current `docs.jsonld` contract before introducing or changing frontend API routes
- if backend source files and frontend assumptions disagree, re-check `docs.jsonld` before changing the frontend
- if `docs.jsonld` and live endpoint behavior disagree, document the mismatch in the task and avoid silently hardcoding a third contract in the frontend

## Cursor Pagination Standard

When an admin CRUD resource collection exposes API Platform cursor pagination, the frontend list screen must treat the response as a cursor window instead of as the full dataset.

Use these rules by default:

- request the first collection window with an explicit `itemsPerPage` value
- prefer an explicit deterministic order parameter when the backend contract exposes one
- use the backend-provided `hydra:view.next` and `hydra:view.previous` links for cursor navigation when they are present
- if the backend contract documents cursor parameters directly for a resource, use those exact parameters as the fallback contract
- if `hydra:view` exposes offset-style links such as `page=2` but the backend contract and real endpoint behavior follow cursor filters such as `id[lt]` and `id[gt]`, prefer the cursor fallback contract
- do not build numbered page navigation unless the backend resource explicitly uses offset pagination instead of cursor pagination
- keep the strict frontend/backend pagination contract in one shared client layer instead of rediscovering it per page
- keep row selection scoped to the currently loaded cursor window
- clear the current selection whenever the cursor window changes
- refresh actions must reload the current cursor window instead of resetting the user to the first window
- after successful delete actions, reload the current cursor window from the API instead of mutating only the local array
- keep `itemsPerPage` and cursor handling inside the API client layer so future resources can reuse the same pattern

The frontend should not assume that page numbers are meaningful for cursor-paginated resources, even if a temporary `page` query parameter appears in local debugging examples.

## Mutation Standard

Admin resource mutations should follow one shared interaction pattern wherever practical.

Use these rules:

- keep mutation pending and error state in reusable mutation helpers or hooks instead of duplicating the same `saving` and `error` logic in every form
- use one shared sequential mutation helper for bulk list actions that must process multiple records one by one
- after successful list mutations, refresh the current collection window through the shared grid controller
- keep create, update, delete, and restore actions resource-specific at the API endpoint level but shared at the UI-state level
- show shared success and error feedback after mutations using the common feedback component

## Soft Delete Interaction Rule

If deletion is implemented through a status update instead of a dedicated delete endpoint, the frontend should:

- send one update request per affected record
- use the resource-specific deletion status value defined by the task or API contract
- remove successfully deleted rows from the current grid immediately on the frontend
- clear the selected row state after a successful bulk delete
- show a success message after successful deletion
- show an error message if deletion fails

## Feedback Message Standard

Reusable frontend feedback messages should follow one shared pattern instead of each page inventing its own alert markup.

The standard should support at least:

- `success`
- `error`
- `warning`
- `info`

For standard success messages:

- show a close button with a cross icon on the right side
- allow manual dismissal by clicking the close button
- disappear automatically after 10 seconds
- use an exit animation when disappearing

For error messages:

- keep the same visual component structure
- keep the same manual close behavior
- do not auto-dismiss unless the task explicitly requires it

## Complex Form Strategy

Before complex CMS forms are added, keep one shared strategy for relation fields and conditional form behavior:

- async relation selectors should stay isolated in reusable field components instead of being built inline inside page components
- conditional form sections should derive from explicit field state, not from hidden DOM-only logic
- relation field loading and mutation state should use the same shared mutation and feedback primitives as list views
- resource pages may compose these field blocks differently, but they should not invent incompatible field-loading patterns

## Related Resource Selection Standard

When an admin resource needs to assign or remove related records through another resource grid, the frontend should reuse the ordinary target resource list page in a dedicated selection mode instead of building a separate custom picker per resource.

Use these modes:

- `browse` for the ordinary admin list behavior
- `select` for single-record relation assignment
- `multiselect` for multi-record relation assignment

Use these route rules by default:

- keep ordinary browsing on `/admin/<resource>`
- use `/admin/<resource>/select` for single-selection mode
- use `/admin/<resource>/multiselect` for multi-selection mode
- treat selection mode as a frontend routing concern, not as a backend API parameter

Use these workflow context rules:

- the route or query string must carry the workflow-defining context so the screen can be opened directly or in a new browser tab without losing state
- the canonical context should include at least `parent-resource`, `parent-id`, and `relation-field`
- `redirect-to` may be used as an optional explicit return target, but only for same-origin frontend navigation
- browser storage may keep supplemental navigation details such as the last filtered route, but it must not be the only source of workflow context
- selection-mode list pages should expose one return action back to the parent record workflow target and one separate return action back to the ordinary grid route of the current resource

Use these selection UI rules:

- `multiselect` mode should render row checkboxes in the first grid column
- `select` mode should render single-choice controls in the first grid column
- `select` mode must also expose a clear action in the header so an existing single relation can be removed
- the grid should preload and display the records already related to the current parent entity as selected
- when a `multiselect` collection row exposes related parent ids, mark the checkbox as selected when that row matches at least one `parent-id` from the route context
- prefer deriving that checked state directly from the current collection payload instead of issuing a separate parent fetch
- if the runtime cannot derive a safe relation contract for the current resource from API documentation, the page should fall back to ordinary `browse` mode instead of rendering a broken selector

Use these persistence rules:

- do not require a final `Done` or `Apply` action
- every row toggle must send its own request immediately
- selecting a record should create or replace the relation according to the active mode
- clearing a selected record should remove the relation
- for `multiselect`, send one request per changed row instead of batching the full visible page
- for `select`, replace the relation with one `PATCH` request instead of unlinking and linking through separate requests
- if the single relation is nullable, clearing it should send `null`

Use these backend contract rules:

- resolve relation selection contracts in this order: shared frontend relation registry, then `docs.jsonld`, then ordinary browse fallback
- keep shared relation-registry metadata rich enough to describe where parent ids live inside multiselect child rows so checked state can be derived generically
- prefer standard API Platform relation payloads derived from `docs.jsonld`
- prefer IRI-based payload values unless the documented writable contract for the resource requires another format
- shape the outgoing `PATCH` body from the documented writable field contract instead of hardcoding per-resource assumptions
- keep standard multiselect relation contracts such as `users -> roles`, `users -> groups`, `groups -> roles`, and `roles -> permissions` in one shared frontend registry instead of rediscovering them separately in each page
- when the parent relation field is not writable but the API documents dedicated relation assignment operations, `multiselect` mode may use those documented `POST` and `DELETE` relation endpoints one row at a time
- if `select` mode does not have a documented writable single-relation contract, fall back to ordinary `browse` mode instead of emulating replacement through multiple hidden requests

Use these error-handling rules:

- if a relation toggle request fails, revert only the affected row control
- keep the rest of the loaded grid state intact
- show the backend error through the shared feedback pattern
- after a successful toggle, keep the current cursor window loaded unless the backend response requires an explicit refresh

## Embedded Related Subgrid Standard

When a resource show page needs to expose related collections without forcing the user through multiple navigation hops, prefer embedded accordion subgrids over custom per-resource nested pages.

Use these layout rules:

- render related collections as accordion sections inside the parent resource show page
- keep all sections collapsed by default
- allow multiple sections to stay open at the same time
- load each section lazily when it is opened
- perform a full data reload every time a section is opened again

Use these mode rules:

- embedded subgrids should start in `relation` mode by default
- embedded subgrids may switch into `edit` mode through an explicit toggle inside the section header
- the current mode must be visible through both text and visual styling; do not rely on color alone
- `relation` mode and `edit` mode should use different header or toolbar tones so the mode change is immediately visible

Use these `relation` mode rules:

- show relation checkboxes by default
- preselect checkboxes for records already linked to the current parent resource
- show only `View` row actions in this mode
- hide `Create`, `Edit`, row `Delete`, and bulk `Delete` actions in this mode
- persist every attach or detach action immediately, following the related-resource selection standard
- show a success or error message inside the section after each attach or detach attempt

Use these `edit` mode rules:

- `edit` mode is for CRUD on the child resource, not for relation assignment
- when the section enters `edit` mode, clear the relation-selection UI state from the grid surface instead of mixing it with CRUD selection semantics
- do not expose bulk delete inside embedded subgrids
- show `Create`, `Edit`, and row `Delete` actions in this mode
- keep the section in `edit` mode after a successful create or edit action
- use an embedded side panel inside the active accordion section for `Create`, `Edit`, and `View` instead of opening a new tab from embedded subgrids

Use these side-panel rules for embedded `View`, `Create`, and `Edit` actions:

- when a child record action opens inside the section, split the active accordion section into two columns
- keep the related grid in the left column
- render the child resource `create`, `edit`, or `view` content in the right column
- provide one explicit close action in the right column that returns the section to the grid-only layout
- keep the side panel state explicit, with at least `closed`, `create`, `edit:<id>`, and `view:<id>` states
- keep `view` inside the side panel read-only and do not render nested embedded subgrids inside that side-panel `view`
- after a successful `create` or `edit`, refresh the left-column grid and keep the section in `edit` mode
- prefer extracting reusable form and details content components from route pages instead of trying to mount full route shells inside the side panel
- keep the standalone `/admin/<resource>` routes available even after the side-panel workflow exists

Use these message and feedback rules:

- reserve a fixed-height feedback area directly below the section heading so success and error messages do not shift the layout
- keep the feedback slot rendered even when it is empty
- prefer one local message area per section over unrelated global toasts
- after a successful relation toggle, update the message content without collapsing the reserved space

Use these scope rules:

- start this standard with user-facing related sections such as `roles` and `groups`
- keep derived collections such as effective `permissions` read-only unless the backend later exposes a direct writable contract
- treat embedded subgrids as a show-page workflow enhancement, not as a replacement for the standalone `/admin/<resource>` routes

## Resource Test Pattern

As admin CRUD modules grow, prefer reusable test helpers over resource-local mock builders when list behavior follows the shared grid standard.

Shared test patterns should cover:

- cursor page fixtures
- list navigation
- refresh behavior
- bulk actions
- form mutation flows

## User Related Resource Rollout Map

When expanding the CMS around the existing `users` resource, prefer adding standalone related resources before adding more user-local custom screens.

Use this rollout order by default:

1. `roles`
2. `groups`
3. `permissions`
4. relation entry points from `users`
5. read-only effective user permissions view, if still needed after the first four steps

Use these implementation rules:

- `roles`, `groups`, and `permissions` should each become first-class admin CRUD resources with their own list, create, show, and edit routes under `/admin`
- relation assignment should reuse the shared `select` and `multiselect` grid modes instead of introducing resource-local picker components
- `users -> roles` and `users -> groups` should be treated as editable relations
- `users -> permissions` should be treated as derived read-only data unless the backend later exposes a direct writable permission-assignment contract for users
- avoid exposing join resources such as `userRoles` and `userGroups` as primary admin CRUD screens unless a task explicitly requires direct join-entity management

Use this frontend delivery sequence for each new resource:

1. add typed API client functions and TypeScript models
2. add list page on the shared cursor-grid foundation
3. add create, show, and edit pages on the shared mutation foundation
4. add admin route registration and admin menu integration
5. add resource tests for list navigation, refresh, bulk delete, and form flows
6. add relation entry routes from `users` only after the standalone resource screens are working

Use this relation rollout sequence from `users`:

1. add `users -> roles` multiselect entry flow
2. add `users -> groups` multiselect entry flow
3. add `users -> permissions` read-only summary or dedicated read-only screen if the product still needs direct visibility

When the backend exposes standard ApiPlatform nested-property filters for related collections, prefer ordinary browse routes with filter query parameters for visibility flows:

- `roles` filtered by direct user links: `userRoles.user.id[]=<userId>`
- `groups` filtered by direct user links: `userGroups.user.id[]=<userId>`
- `permissions` filtered by directly assigned user roles: `rolePermissions.role.userRoles.user.id[]=<userId>`

Keep selection-mode routes for assignment flows, and keep ordinary filtered browse routes for visibility flows.
When the backend exposes standard ApiPlatform serializer groups through `groups[]`, include the documented group names in related-resource browse and selection-mode collection requests whenever the frontend needs stable related ids in collection rows.

Keep this standard `multiselect` mapping unless the backend contract explicitly changes:

- `users -> roles` through `userRoles`: `groups[]=role:with-user-ids`
- `users -> groups` through `userGroups`: `groups[]=group:with-user-ids`
- `groups -> users` through `users`: `groups[]=user:with-group-ids`
- `groups -> roles` through `roles`: `groups[]=role:with-group-ids`
- `roles -> permissions` through `permissions`: `groups[]=permission:with-role-ids`

When a resource details page is opened from a related-resource browse flow, keep the parent workflow target in the URL and show two explicit return actions on the details page:

- back to the parent record
- back to the ordinary grid route of the current resource

Before implementation for a user-related resource is considered complete, verify:

- the backend resource appears in `docs.jsonld`
- cursor pagination works on the standalone list route
- create and update requests match the documented writable contract
- relation selection mode either works from the documented contract or explicitly falls back to ordinary browse mode
- lint, test, and build checks pass

## Layout And Routing Integration

Generated or implemented CRUD resources must be integrated into the shared admin application structure.

They must:

- render inside the common `AdminLayout`
- participate in the shared admin routing tree
- prefer route-level lazy loading as the admin area grows
- behave as part of the existing admin application instead of as isolated standalone pages
