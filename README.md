# kanban-frontend

Vue 3 + Vite + TypeScript + Pinia frontend for the multi-user Kanban app. Pairs with [kanban-backend](https://github.com/Most-Fullstack/kanban-backend) (Go / pgx / Postgres) and is orchestrated from [kanban-control-pane](https://github.com/Most-Fullstack/kanban-control-pane).

## Stack

- Vue 3 (`<script setup lang="ts">` everywhere) + `vue-router` + Pinia (setup syntax).
- Vite + `vue-tsc` for type-checking.
- Axios with a shared instance in `src/api/http.ts` (401 + 403 handler hooks registered from `main.ts`, no Pinia imports inside `http.ts`).
- Tests: Vitest + `@vue/test-utils` + happy-dom for unit/component; Playwright for e2e.

## Layout

```
src/
├── api/           projects.ts, members.ts, tasks.ts, http.ts, auth.ts, types.ts
├── stores/        Pinia: auth.ts, projects.ts, tasks.ts
├── router/        routes + auth guard
├── views/         LoginView, RegisterView, ProjectsView, ProjectBoardView
└── components/    NavBar, ProjectCard, ProjectBoard, TaskCard, MembersPanel,
                   AddMemberDialog, RoleSelect, AssigneeSelect
tests/             vitest specs (mirror src/ structure)
e2e/               Playwright specs + helpers
```

## Commands

```
npm install              # one-time
npm run dev              # Vite dev server on :5173 (proxies /api/* to :8080)
npm run build            # vue-tsc + vite build
npm run type-check       # vue-tsc --noEmit
npm test                 # vitest run
npx playwright test      # e2e against the running stack (db + backend + frontend)
npx playwright install   # one-time browser install
```

## Wire format contract

All request and response JSON keys are **camelCase** (`callerRole`, `memberCount`, `assigneeId`, `toStatus`, `toIndex`, `orderedTaskIds`). The backend matches; do not introduce a translation layer. Unit suites on either side will not catch case-mismatches because their fixtures match themselves — Playwright e2e or a live-stack curl is required per new endpoint.

## Local dev against the backend

1. From `kanban-control-pane`, run `docker compose up -d --build db backend` to bring up Postgres + the Go API on `:8080`.
2. From here, `npm run dev` — Vite proxies `/api/*` to `:8080`, so the dev experience is single-origin.

## Conventions

- Pinia stores use **setup syntax**. Store API is the contract — don't refactor signatures casually.
- `Task.id` and `ProjectSummary.id` are `number | string`; the string form is the **optimistic temp-id during create**, swapped to the real numeric id on POST resolve.
- Optimistic updates snapshot prior state and roll back on error. Per-item errors land in `store.itemErrors[String(id)]`.
- 401 from any endpoint clears auth + projects + tasks stores and redirects to `/login`.
- 403 from any endpoint surfaces a toast and refetches the current project (caller's role may have just been demoted).
- Design tokens live as CSS variables in `App.vue` global `<style>`. Per-component styles are scoped.
- No comments unless the **why** is non-obvious.
