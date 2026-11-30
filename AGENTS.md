# AGENTS.md

Guidance for AI coding agents working in this repository. Read this first, then
check the specs and design notes under `openspec/` for current requirements.

## What this project is

**mockable** — a self-hosted, single-user Next.js app: turn one prompt into five
layout-divergent HTML/CSS mock proposals, refine the pick into a multi-page
clickable prototype, and share it via a public no-login link. Bring-your-own-key
LLM access (the server holds no secrets). Architectural decisions are recorded
in the project's OpenSpec artifacts and are binding.

**Stack:** Next.js 16.4 (App Router, TypeScript), Tailwind v4, Drizzle ORM +
better-sqlite3 (SQLite file), Vercel AI SDK (`ai` + `@ai-sdk/openai-compatible`),
Vitest + Testing Library (jsdom), Playwright E2E.

## Commands

```bash
# `.env` is developer-owned: never create, edit, or delete it. For one-off
# commands that need DATABASE_URL, pass it inline for that invocation:
#   PowerShell:  $env:DATABASE_URL="file:./mockable.db"
#   POSIX:       DATABASE_URL=file:./mockable.db npm run build
npm install
npm run db:migrate          # apply migrations to DATABASE_URL
npm run dev                 # dev server

npm test                    # unit + component tests (Vitest)
npm run test:e2e            # Playwright E2E (mocked LLM, real server + SQLite)
npm run lint                # ESLint
npm run check:portability   # guard: no non-portable Next.js/Vercel features
npm run check               # lint + portability + unit tests

npm run db:generate         # generate Drizzle migrations after schema changes
npm run build && npm start  # production (requires DATABASE_URL)
```

E2E first run: `npx playwright install chromium`.

## Repo layout

- `app/` — pages (`/`, `/new`, `/project/[id]`, `/p/[slug]`, `/settings`) and
  API route handlers (`app/api/generations`, `app/api/projects/**`).
- `lib/db/` — `schema.ts`, `client.ts` (singleton + migrations), `queries.ts`
  (all query helpers), `migrations/`.
- `lib/llm/` — `catalog.ts` (headers/defaults), `providers.ts` (header parsing +
  OpenAI-compatible model build), `prompts.ts`, `archetypes.ts`, `validate.ts`,
  `errors.ts`, `generate.ts` (single chokepoint), `generate-valid.ts`, `intent.ts`,
  `mock.ts` (deterministic LLM for tests).
- `lib/` — `settings.ts` + `llm-client.ts` (browser BYOK), `preview/runtime.ts`,
  `sse.ts`, `http.ts`, `env.ts`, `share.ts`, `page-name.ts`, `types.ts`.
- `components/` — client UI (settings form, pick grid, editor shell, preview
  frame, share player, projects home).
- `tests/` — `api/`, `llm/`, `db/`, `components/`. `e2e/` — Playwright specs.
- `scripts/` — `migrate.ts`, `check-portability.mjs`, `e2e-clean.mjs`.
- `openspec/` — change artifacts (`changes/`), main specs (`specs/`).

## Non-negotiable rules

1. **Portability discipline.** No server actions (`"use server"`), no
   middleware, no edge runtime, no `next/image`, no Vercel products. Route
   handlers use standard Web `Request`/`Response`; DB-backed pages/routes set
   `export const dynamic = "force-dynamic"` and `export const runtime = "nodejs"`.
   `npm run check:portability` must pass — if you add a feature that trips it,
   remove the feature, not the guard.
2. **BYOK.** Never store, log, or echo the user's API key server-side. Keys
   and the model deployment URL live in the browser (`localStorage`), travel as
   `x-llm-api-key` / `x-llm-base-url` / `x-llm-model` headers, and are used
   transiently per request. Use `mapLlmError`/`redactSecrets`/`safeErrorForLog`
   from `lib/llm/errors.ts`. Never add an LLM key env var.
3. **SQL discipline.** Stay on boring SQL: no SQLite-specific JSON functions,
   no raw dialect SQL — the Turso/Postgres swap must stay cheap. IDs are text
   UUIDs; timestamps are ISO text. Prefer `lib/db/queries.ts` helpers; add new
   ones there instead of sprinkling Drizzle calls through routes.
4. **Generated mocks are untrusted display data.** Render in
   `<iframe sandbox="allow-scripts">` **without** `allow-same-origin`. The
   `page://` click runtime is injected at render time only
   (`lib/preview/runtime.ts`); never store it in page HTML. Generated pages must
   stay self-contained and script-free — the validator enforces it; don't relax it.
5. **Cross-platform always.** Dev happens on Windows and macOS; production runs on
   Linux. Every command must work on all three: use Node scripts (`node
   scripts/...`) instead of POSIX-only shell in npm scripts and Playwright's
   `webServer`, use `path.join`/`path.sep` (never string-concat separators), and
   never assume `/tmp`.
6. **Keep OpenSpec artifacts coherent.** When a behavior change is tracked by an
   OpenSpec change, update its delta specs, design notes, and task checkboxes in
   the same work. Run `openspec validate <change>`; never archive a change
   without the user's explicit confirmation.
7. **Never touch `.env` or commit secrets.** `.env` is developer-owned local
   configuration — do not create, edit, or delete it (it is gitignored for a
   reason). When a command needs an environment variable, pass it inline for
   that one invocation. Never commit secrets, API keys, tokens, cookies, or real
   credentials to code, tests, fixtures, docs, or commit messages; tests use
   obvious fakes such as `sk-test-key`. If a secret is ever exposed, stop and
   tell the user.
8. **No global installs.** Packages must be project-local whenever possible:
   install with `npm install <pkg>` or `npm install -D <pkg>` so `package.json`
   and `package-lock.json` stay authoritative. Never use `npm install -g` or
   install tooling globally; prefer project-local binaries, and add a missing
   tool as a devDependency instead of running it ad hoc. Browser binaries from
   `npx playwright install chromium` are fine — they are not npm packages.
9. **Never block.** All code must be non-blocking: prefer `async`/`await` for
   every function that touches I/O, network, the filesystem, the database, or an
   LLM call, and `await` promises rather than returning them bare or mixing in
   `.then()` chains. Do not run CPU-heavy or long-running work synchronously on a
   request path — stream it (see `lib/sse.ts`) or hand it off. In scripts use the
   `node:fs/promises` API and `await`ed child processes instead of
   `readFileSync`/`execSync`-style calls. When a loop performs independent async
   work, run it concurrently with `Promise.all`/`Promise.allSettled` rather than
   serializing awaits. One deliberate exception: `better-sqlite3` is synchronous
   by design — keep its calls short and local inside `lib/db/queries.ts`, and
   never introduce synchronous I/O anywhere else.

## Cross-platform notes (Windows / macOS / Linux)

- **Vitest + Node ≥ 22.4.** Newer Node ships an experimental native `localStorage`
  that is `undefined` without `--localstorage-file`; inside Vitest's jsdom
  environment it shadows jsdom's storage and breaks browser tests. `vitest.setup.ts`
  grafts a real jsdom `Storage` when that happens. Keep that block — it is dormant
  on Node versions without the native global.
- **Playwright webServer.** `playwright.config.ts` runs
  `node scripts/e2e-clean.mjs && npm run dev -- -p 3100`. Keep the cleanup in a
  Node script — POSIX-only `rm -rf`/`mkdir -p` breaks Windows. `.e2e/` is created
  automatically by `createDatabase()`.
- **Aggregate check scripts.** Any path comparison (e.g. excluding a file during a
  scan) must normalize separators — `path.relative()` returns backslashes on
  Windows.
- **`npm install` warnings about install scripts** (esbuild/better-sqlite3
  postinstall) are benign in this npm version; prebuilt binaries still load.
- **Build needs a database URL.** `app/layout.tsx` calls `assertDatabaseUrl()` at
  module scope, so `npm run build` fails fast without `DATABASE_URL` — set it
  inline for that command; never create or edit `.env`.

## Testing

- Unit/component tests live in `tests/**/*.test.{ts,tsx}` and run under Vitest.
  jsdom tests start with the per-file pragma `// @vitest-environment jsdom`.
- DB tests use `createDatabase(":memory:")` — never touch the real file.
- API route tests call the exported handlers directly with `new Request(...)`,
  mock `@/lib/db/client` when the route uses `getDatabase()`, and mock the single
  LLM chokepoint `@/lib/llm/generate`. Component tests mock `@/lib/llm-client`.
- E2E runs the real Next dev server and a real SQLite DB at `.e2e/e2e.db` with
  `MOCKABLE_LLM=mock` (deterministic HTML from `lib/llm/mock.ts`) — no network or
  API key needed. Do not weaken this into a stubbed-LLM unit test.
- Playwright `getByLabel` is substring-matched: when one label is a prefix of
  another ("Model" vs "Model deployment URL"), pass `{ exact: true }`.
- Before calling work done, run `npm run check`, `npm run test:e2e`, and a build
  with `DATABASE_URL` set inline (never by writing `.env`); delete any
  `mockable.db` you created.

## Coding conventions

- Next.js 16: route/page `params` are a `Promise` — `const { id } = await context.params`.
- Every DB-backed page/route exports `dynamic = "force-dynamic"`; every route
  exports `runtime = "nodejs"`. Keep `better-sqlite3` in
  `next.config.ts` `serverExternalPackages`.
- Route handlers follow the existing shape: read the body with
  `await request.json().catch(() => ({}))`, validate inputs with explicit 400s,
  return `json(...)` from `lib/http.ts`, and wrap the handler in
  `try { ... } catch (error) { return errorResponse(error); }`.
  `LlmConfigError` → 400, `DuplicatePageNameError` → 409.
- LLM failures go through `mapLlmError` (safe copy, Settings pointer). Never
  include raw provider text or any header values in responses or logs.
- SSE uses `lib/sse.ts` (`encodeSse`, `consumeSse`, `parseSseEvents`) — keep
  route handlers on plain Web `Request`/`Response`.
- Client code: `"use client"` only where hooks/state are needed; import via the
  `@/` alias; components and lib modules are kebab-case files with named exports.
- Read `NEXT_PUBLIC_*` vars at call time (Next inlines them at build), as
  `lib/settings.ts` does.
- Page names are canonical slugs (`lib/page-name.ts`) because they are embedded
  verbatim in `page://` links; always normalize through that helper.
- Async by default: route handlers are `async` and every I/O, DB, or LLM call is
  `await`ed. Independent work goes in `Promise.all`/`Promise.allSettled` (see
  `app/api/generations/route.ts`, which fans out five parallel calls). Use
  `node:fs/promises` in scripts. Only `better-sqlite3` may be synchronous.
- Comments explaining a trade-off should say why the alternative was rejected,
  not just restate the code.

## OpenSpec workflow

This repo is OpenSpec-managed. Each change lives under `openspec/changes/<change>/`
with its own proposal, spec deltas, design notes, and task list. Archived changes
sync their specs into `openspec/specs/`.

```bash
openspec list --json                         # changes + project root
openspec status --change <change> --json
openspec instructions apply --change <change> --json   # context + task progress
openspec validate <change>
```

- Follow the skills in `.agents/skills/`: propose → apply → verify → archive.
  Verification is `openspec-verify-change`; it is advisory, not an archive gate.
- Update `tasks.md` checkboxes as work lands, and keep proposal/specs/design in
  sync with the code. A behavior change without an artifact update is incomplete.
- Do not archive without explicit user confirmation, and do not hand-edit
  `openspec/specs/` — let archive/sync own it.

## Common pitfalls

- Storing the preview runtime or any injected script in page HTML — never do it;
  inject at render time (`injectPreviewRuntime`).
- Adding `allow-same-origin` to the preview sandbox — forbidden.
- Regenerating pages with scripts/external resources — the validator rejects it;
  fix the prompt/validator, not the check.
- Putting SQL or provider SDK wiring directly in routes instead of
  `lib/db/queries.ts` / `lib/llm/providers.ts`.
- Assuming `/tmp`, `rm`, `mkdir -p`, or `/` path separators.
- Trusting `getByLabel("Model")` in Playwright when "Model deployment URL" exists.
- Forgetting that `npm run build` needs `DATABASE_URL` (set it inline).
- Creating, editing, or deleting `.env`; committing a real secret; running
  `npm install -g` (see rules 7–8).
- Leaving verification artifacts behind (`node_modules`, `mockable.db`,
  `.e2e/`, `test-results/` are gitignored; remove the ones you created when
  finishing a task).


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
