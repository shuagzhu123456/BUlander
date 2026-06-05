---
name: "vue3-admin-js"
description: "Build or extend Vue 3 JavaScript enterprise admin systems using a common China enterprise stack: Vite, Vue Router, Pinia, Element Plus, Axios, Sass, and ECharts. Use when Codex needs to scaffold a new back office, dashboard, operations console, CRM, ERP, CMS, or admin project, add business modules, design RBAC menus and button permissions, standardize project structure, or refactor an existing Vue 3 admin project while staying on JavaScript instead of TypeScript."
---

# Vue3 Admin JS

## Overview

Use this skill to keep Vue 3 enterprise admin work aligned with mainstream domestic enterprise practice while staying on plain JavaScript. Default to maintainable, low-friction choices over novelty.

When adding or updating Chinese module comments or file header comments, read `references/module-comment-examples.md` and follow its short templates.

Recommended baseline stack:

- `vue@3`
- `vite`
- `vue-router`
- `pinia`
- `element-plus`
- `axios`
- `sass`
- `echarts`
- `pnpm`
- `eslint + prettier + husky + lint-staged`

Stay with JavaScript unless the user explicitly asks for TypeScript migration.

This skill is intended to be reusable across back-office project types such as:

- mall admin
- dashboard and BI panels
- CRM
- ERP
- CMS
- operations console
- internal management tools

## Workflow

1. Inspect the repo before changing architecture.
2. Reuse the existing UI and engineering conventions if the project already has them.
3. If starting from scratch, scaffold with `Vite + Vue + JavaScript`.
4. Build the base shell first: layout, router, store, request wrapper, auth, and styles.
5. Add business modules after the permission skeleton is working.
6. Run available lint and build checks before finishing.

## Project Defaults

Use this folder structure unless the repo already has a better-established pattern:

```text
src/
  api/
    modules/
  assets/
  components/
  composables/
  constants/
  directives/
  layout/
  router/
    modules/
  store/
    modules/
  styles/
  utils/
  views/
    login/
    dashboard/
    user/
    customer/
    report/
    approval/
    content/
    system/
```

Default module priority:

- Login and logout
- Dashboard and business overview
- Core business modules
- User or customer management
- Content or data management
- Workflow or approval modules
- Role, menu, and permission management
- System settings

## Routing And Permission Rules

Implement `RBAC` by default:

- Route permission: decide whether a page can be visited
- Button permission: decide whether actions such as create, edit, delete, export, audit can be used
- Data permission: keep as an extension point if backend supports department or self-only scopes

Expected backend payload shape:

```js
{
  token: '...',
  userInfo: {
    id: 1,
    name: 'admin'
  },
  roles: ['admin'],
  permissions: [
    'customer:list',
    'customer:create',
    'customer:update',
    'customer:delete',
    'report:export'
  ],
  menus: []
}
```

Prefer:

- dynamic route generation from backend menus
- a button-permission directive such as `v-permission`
- a helper such as `hasPermission('customer:create')`

## Request Layer Rules

Wrap `axios` in one place, usually `src/utils/request.js`.

Handle these concerns centrally:

- `baseURL`
- timeout
- auth token injection
- business code handling
- `401` redirect or relogin flow
- upload and download helpers
- duplicate-submit protection when needed

Prefer one normalized response contract across modules, for example:

```js
{
  code: 200,
  message: 'success',
  data: {}
}
```

Do not scatter `res.code === 200` checks through every page if the project can standardize this at the request layer.

## Implementation Rules

- Prefer JavaScript `setup` syntax and keep components readable.
- Use `Pinia` only for cross-page or global state; keep page-local state in the page.
- Keep API files separate from view files.
- Use `Element Plus` components for tables, forms, dialogs, pagination, trees, and uploads unless the repo already standardizes something else.
- Use `ECharts` for dashboards and operational charts.
- Put reusable admin widgets in `src/components`, not inside one page folder.
- Use `Sass` variables or CSS variables for theme values instead of hardcoded repeated colors.
- Add brief comments only where the business logic is not obvious.
- Add concise Chinese comments for every module file so the module responsibility is obvious at a glance. This includes page modules, API modules, store modules, router modules, utility modules, and reusable business components.

## Code Style Rules

- Prefer single-file components with this order: `script`, `template`, `style`.
- Prefer `script setup` for new Vue components unless the repo clearly uses another style.
- Use `const` by default and use `let` only when reassignment is necessary.
- Keep function names action-oriented and business-readable, such as `fetchCustomerList`, `handleDelete`, `openEditDialog`.
- Avoid one-letter variable names except for short callback locals such as `item`.
- Keep component methods small; extract repeated logic into `utils`, `composables`, or `components`.
- Do not mix API requests, heavy data shaping, and UI event handling into one long function.
- Prefer early returns over deeply nested `if` blocks.
- Keep import ordering stable: framework, third-party packages, aliases, relative files.
- Do not add abstraction layers only for formality. Add them only when they reduce duplication or clarify ownership.
- Put a concise Chinese module comment near the top of each new or substantially rewritten file, for example the page purpose, API domain, store responsibility, or utility scope.

## Vue Component Rules

- Keep one page component responsible for one business page, not multiple unrelated areas.
- Split large dialogs, filter forms, and table toolbars into child components when the page becomes hard to scan.
- Keep props and emits explicit. Do not rely on implicit shared state between sibling components.
- Use computed state for derived values. Do not duplicate the same state in multiple refs unless necessary.
- Use watchers sparingly. Prefer computed values or explicit event-driven updates first.
- Use `defineExpose` only when parent-child imperative control is truly needed.
- Keep route-level pages in `views` and reusable visual blocks in `components`.

## Page Generation Rules

- When generating or extending a page, do not rewrite existing UI if the current UI structure is already usable.
- Prefer keeping the existing template and styles intact and only supplement the missing logic.
- Page logic should usually include these concerns when the business page needs them: data requests, pull-down refresh, pull-up load more, and page lifecycle handling.
- If the current project is a standard web admin rather than a mobile container, map pull-down refresh and pull-up loading to the equivalent interaction model already used by the project, such as refresh buttons, infinite scroll, paginated loading, or scroll-triggered loading.
- If a page already has stable rendering but weak logic, patch the script logic first instead of restructuring the visual layer.

## Store Rules

- Put only cross-page, session-level, or layout-level state into `Pinia`.
- Do not put every table query form into the store by default.
- Separate stores by responsibility, such as `user`, `app`, `permission`, `tagsView`.
- Keep async actions in stores focused on auth or global bootstrap concerns. Feature CRUD requests should usually stay in feature modules.
- Clear persisted auth and permission state explicitly on logout.

## API And Data Rules

- Keep one API module per business domain, such as `customer.js`, `report.js`, `user.js`.
- Name request functions by business action, not by HTTP verb alone.
- Normalize table query params, pagination params, and export params in one place.
- Convert backend enums, booleans, and status fields into UI-friendly text through constants or small mapper functions.
- Do not hardcode mock values into production pages unless they are clearly marked and temporary.
- If the backend contract is unclear, isolate assumptions in one adapter layer instead of spreading them across pages.
- Prefer generic domain naming when the project is not commerce-specific, such as `customer`, `content`, `approval`, `report`, `system`, `dictionary`.

## Styling Rules

- Use `scss` consistently for page and component styles.
- Prefer scoped styles for page-local presentation and global styles only for tokens, resets, utilities, and Element Plus overrides.
- Use design tokens through Sass variables or CSS variables for colors, spacing, radius, border, and shadows.
- Avoid inline styles unless the value is truly dynamic and hard to express with classes.
- Keep spacing on a stable scale, such as `4/8/12/16/20/24/32`.
- Keep list pages visually conservative: clear filters, stable table density, obvious primary actions.
- Use color semantically: primary for actions, success for positive status, warning for risky attention, danger for destructive actions.
- Do not overdecorate enterprise admin pages with heavy gradients, oversized shadows, or noisy backgrounds unless the user explicitly wants a branded dashboard style.
- Prefer a neutral, reusable visual system that can fit multiple industries instead of commerce-only visual metaphors.

## Page Layout Rules

- For list pages, prefer this structure: page header, filter area, action bar, table, pagination.
- For edit pages, keep primary actions fixed in a predictable location, usually top-right or bottom action bar.
- Keep drawers and dialogs focused. If a form becomes too large, move it to a dedicated page.
- Use consistent empty states, loading states, and no-permission states.
- Keep dashboard cards aligned in a clear grid and make metric hierarchy obvious.

## Form Rules

- Keep label wording business-facing and consistent with the backend domain language.
- Mark required fields clearly and keep validation messages direct.
- Validate before submit and prevent duplicate submission while the request is pending.
- For destructive operations, require confirmation dialogs with specific business wording.
- Reuse shared form field blocks for repeated business forms such as base info, status, owner, tags, and remarks.

## Table Rules

- Keep table columns stable and ordered by business priority.
- Put high-frequency operations in visible action buttons and low-frequency operations into dropdown menus if needed.
- Format money, date, inventory, and status values consistently across modules.
- Support selection, batch actions, and export only when the business scenario justifies them.
- Avoid horizontally overgrown tables; move low-value fields into detail views when necessary.

## Development Rules

- Inspect existing scripts in `package.json` before adding new tooling or commands.
- Reuse existing utilities, directives, and components before creating new ones.
- Make the smallest change that solves the request cleanly. Do not refactor unrelated areas without reason.
- If you find conflicting local changes, stop only when they block safe work; otherwise work around them.
- Keep new dependencies to a minimum and justify each one by clear benefit.
- Prefer incremental delivery: shell first, then permission, then CRUD, then polish.
- When introducing a new module, add its Chinese module comment in the same pass instead of leaving documentation for later.

## Code Modification Rules

- Read the target file and nearby related modules before editing.
- Prefer the smallest safe change when modifying an existing feature.
- Do not affect existing working features while implementing the new request.
- Make local changes only. Do not delete and rewrite a whole file unless the user explicitly asks for a rewrite or the file is irreparably broken.
- Preserve established naming, file placement, and interaction patterns unless they are the problem being fixed.
- Do not rewrite a whole page only to change one field or one interaction.
- Keep unrelated formatting churn out of the diff.
- When changing shared logic, check its impact on at least the obvious dependent pages.
- If changing backend field names or response handling, update all directly affected consumers in the same pass.
- If a requested change reveals structural debt, fix only the portion necessary to make the current task reliable.
- After modifying code, report which files were changed and how to test the change.

## Output Rules

- Summaries to the user should be concise and practical.
- Report what changed, where it changed, and any constraints or assumptions that remain.
- Mention verification status clearly: build passed, lint passed, or not run.
- If something could not be completed, state the blocker directly instead of hiding it behind vague language.
- When multiple implementation options exist, prefer the one that best matches existing repo conventions and domestic enterprise admin expectations.
- Mention when Chinese module comments were added or updated if that was part of the change.
- After completing a task, explicitly include: which files were modified, the core logic summary, how to test, and any noteworthy considerations.

## Delivery Checklist

Before finishing, verify that the result includes:

- a coherent layout shell
- login flow and auth persistence
- router guards
- permission-aware navigation
- request wrapper
- at least one complete CRUD example page when scaffolding from scratch
- lint or build verification if scripts exist

## Typical Requests

- `Use $vue3-admin-js to scaffold a Vue 3 JavaScript admin project with login, layout, and RBAC.`
- `Use $vue3-admin-js to add user, report, and approval modules to this existing admin repo.`
- `Use $vue3-admin-js to refactor this Vue 3 backend project into a more standard domestic enterprise structure without TypeScript.`
