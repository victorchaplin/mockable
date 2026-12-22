# Tasks

## 1. Dependencies and data model

- [ ] 1.1 Add `@codesandbox/sandpack-react` and a JSX parser dependency (for example `@babel/parser`) with project-local `npm install`; verify `npm install` succeeds and `npm run check:portability` still passes
- [ ] 1.2 Replace the Drizzle schema with `projects(id, name, prompt, code, share_slug unique nullable, created_at, updated_at)` and remove `pages`, `generations`, and `proposals`; generate the migration with `npm run db:generate` and verify it applies cleanly to a temporary SQLite database
- [ ] 1.3 Update `lib/db/queries.ts` for the new project model (create with prompt/code, update code, remove page/proposal/generation helpers); verify `tests/db/` covers project creation, code updates, rename, delete, and share-slug behavior

## 2. Code generation, prompt rules, and code gate

- [ ] 2.1 Rewrite `lib/llm/prompts.ts` with generation and refinement prompts for one complete default-exported `App` React component (Tailwind classes, `lucide-react` icons, `useState` screen switching, realistic dummy data, loading/empty/error states, no network or placeholders); remove `lib/llm/archetypes.ts`; verify prompt unit tests pass and no archetype references remain
- [ ] 2.2 Replace `validateHtml` in `lib/llm/validate.ts` with a code gate that unwraps fences, parses JSX, requires a default-exported `App`, allows only `react`/`react-dom`/`lucide-react` imports, and rejects blocked network/escape APIs, external resource URLs, and truncation placeholders; verify new tests under `tests/llm/` cover accepted and rejected cases
- [ ] 2.3 Update `lib/llm/generate-valid.ts` (or its successor) to run the code gate with one retry and actionable errors, and rewrite `lib/llm/mock.ts` to return deterministic interactive React code; verify `tests/llm/` generation and retry tests pass under `MOCKABLE_LLM=mock`

## 3. Preview runtime and security boundary

- [ ] 3.1 Add `lib/preview/sandpack-config.ts` (single-file `App.jsx`, pinned `react`/`react-dom`/`lucide-react` dependencies, Tailwind browser styling, configurable `bundlerURL`) and `components/mock-preview.tsx` with `mode: "sandpack" | "stub"`; verify config unit tests pass and stub mode renders without Sandpack
- [ ] 3.2 Plumb a server-read `MOCKABLE_PREVIEW=stub` flag from pages to `MockPreview` without `dangerouslySetInnerHTML`/eval; document the env in `example.env` and update `AGENTS.md` rules (isolated preview, code gate, no secrets in preview, never same-origin bundler); verify the stub-mode component test and `npm run check:portability` pass
- [ ] 3.3 Update `components/share-player.tsx` and `app/p/[slug]/page.tsx` to render the interactive mock through `MockPreview` with the sandbox notice and without page tabs or API calls; verify the share-player component test passes with stub preview

## 4. API routes

- [ ] 4.1 Add `POST /api/projects/generate` SSE (BYOK headers, prompt validation, code-gate retry, project creation, `status`/`project`/`code`/`error`/`done` events) and remove `/api/generations` and `/api/projects/from-proposal`; verify route tests with mocked `@/lib/llm/generate` cover success, retry, failure-without-project, and BYOK errors
- [ ] 4.2 Add `POST /api/projects/[id]/refine` SSE using the prompt plus current saved code, persisting validated code on success and leaving old code intact on failure; verify route tests cover success, invalid-output retry, failure, missing project, and BYOK errors
- [ ] 4.3 Extend `PATCH /api/projects/[id]` to save gate-validated `code` alongside `name` (invalid code returns 422 and keeps previous code); remove `/api/projects/[id]/pages/**` routes and dead page helpers (`lib/preview/runtime.ts`, `lib/page-name.ts`, `lib/llm/intent.ts`); verify route tests for valid/invalid code save and rename pass plus `npm run lint` and `npx tsc --noEmit`

## 5. UI flows

- [ ] 5.1 Replace `components/new-mock-flow.tsx` and the `/new` page with a single prompt → `/api/projects/generate` SSE → redirect to `/project/[id]` flow, including settings notice and error states; verify component tests cover success, failure, and redirect
- [ ] 5.2 Simplify `components/editor-shell.tsx` and `app/project/[id]/page.tsx` to chat refinement via `/refine`, live `<MockPreview>`, one React code panel saving via PATCH, Reset flow preview remount, and share controls; remove page tabs/missing-page/add-page UI; verify component tests with mocked `MockPreview` and `llm-client` cover chat, code save, reset, and errors
- [ ] 5.3 Update `app/page.tsx` and `components/projects-home.tsx` for the page-less project list and new-mock entry; verify component tests for listing, rename, delete, and shared badge pass

## 6. E2E and integration

- [ ] 6.1 Set `MOCKABLE_PREVIEW=stub` in the Playwright webServer env and rewrite `e2e/mockable.spec.ts` for prompt → mock → refine → manual edit → reset → share → revoke; verify `npm run test:e2e` passes offline
- [ ] 6.2 Add an opt-in real-Sandpack smoke spec and `npm run test:e2e:sandpack` script (outside the default E2E run) that opens a real preview and a share link; verify it runs locally with network and document the command in `AGENTS.md`
- [ ] 6.3 Run final verification with `npm run check`, `npm run test:e2e`, and `DATABASE_URL=file:./mockable.db npm run build`; remove generated artifacts (`mockable.db`, `.e2e/`, `test-results/` if created) and verify the intended diff only remains

## Workflow follow-up

- Review implementation against the delta specs and design, then verify with `openspec validate react-flow-mocks` and the verify-change workflow.
- Archive the change after user confirmation and sync any remaining specs.
