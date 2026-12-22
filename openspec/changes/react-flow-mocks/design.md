# Design

## Context

See `proposal.md` for motivation. This change replaces the HTML/CSS multi-page prototype model created by the archived `mockable-mvp` change with a single interactive React flow mock per project.

Current constraints that still apply:

- Self-hosted, single-user Next.js 16 App Router app with SQLite + Drizzle and an OpenAI-compatible BYOK LLM proxy; the server holds no keys.
- Strict portability discipline (`scripts/check-portability.mjs`): no server actions, no edge middleware, no `next/image`, no Vercel products; route handlers use Web `Request`/`Response`; DB access stays in `lib/db/queries.ts` with boring SQL.
- Cross-platform Windows/macOS/Linux scripts; async by default; `better-sqlite3` is the only synchronous exception.
- The former rule that generated mocks are static, self-contained HTML with no JavaScript is intentionally retired for this change — interactive React code is the product.

## Goals / Non-Goals

**Goals:**

- One interactive, single-file React component per project that behaves like a real UI flow (state-driven screens, modals, forms, validation, loading/empty/error states).
- A simple data model: project holds prompt + code + optional share slug. No page/proposal tables.
- Safe execution of untrusted LLM code via an isolated cross-origin preview and a static code gate.
- Keep BYOK, existing settings UI, projects workspace, and server-stored revocable share links.
- Keep default test suites deterministic and offline-capable using a stub preview mode.

**Non-Goals:**

- Auth, multi-user, teams, deploy pipelines, backend/database provisioning per mock.
- URL-hash code snapshots or share snapshots (share stays server-stored and current).
- Version history/rollback or chat-history persistence.
- Flow graph/visualization, multi-file codebases, WebContainers, or custom npm package installs.
- Self-hosted bundler implementation (leave the configuration seam only).

## Decisions

### D1: Sandpack renders single-file React mocks in the browser

- Use `@codesandbox/sandpack-react` as the preview runtime for both the editor and `/p/[slug]`. Each project's code is placed in a single `App.jsx`; a fixed entry wrapper mounts it. Preconfigure dependencies for `react`, `react-dom`, and `lucide-react`; Tailwind styles are provided via the Tailwind browser build injected by the preview setup so generated code can use utility classes and icons without authoring CSS.
- Keep all Sandpack wiring in one `lib/preview/` config module and one `<MockPreview>` component boundary (with `mode: "sandpack" | "stub"`). Nothing else imports Sandpack directly.
- Bundler URL is configurable (env, default unset → hosted Sandpack bundler). Keep the seam so self-hosting later is configuration, not a rewrite.
- **Alternatives considered:** WebContainers — overkill, slower boot, Node tooling not needed. Server-side build/dev server — heavy, violates portability/simplicity. In-app bundler with own esbuild-wasm/Sucrase setup — we'd own maintenance Sandpack already provides.

### D2: Single chat-driven mock, state-based screens, full-code generation

- A prompt generates one React component for the project — no five-proposal grid, no layout archetypes, no page `page://` links.
- Screens are represented by component state (e.g., `currentScreen` / `currentStep`, modal booleans) plus hardcoded realistic data. Generated code should wire clickable controls to state transitions and include realistic loading (delayed via `setTimeout`), empty, and error states where relevant.
- Keep generation **complete-then-validate** rather than streaming partial JSX into the preview: partial JSX cannot compile, and the review/retry loop needs the complete output. Reuse the SSE channel for progress/status events and emit the final validated code in one event.
- Refinement passes the current saved code plus the user's message and asks for a full updated component (same full-rewrite approach as the old refine flow). Diff/patch output was rejected as less reliable; manual edits remain the baseline because the latest saved code is always included.
- Prompt rules include: one complete JSX file with a default-exported `App`, React hooks (`useState`, `useEffect`), `lucide-react` icons, Tailwind utility classes, no markdown commentary/placeholders/truncation markers, no network calls/real auth/external APIs, local dummy data, and every primary action wired to state.
- BYOK/model selection stays unchanged and endpoint-agnostic. Prompts may mention that code-strong models perform better, but no model is hardcoded.

### D3: Static code gate replaces HTML validation

Replace `lib/llm/validate.ts`'s `validateHtml` with a code validator used by all write paths (generation, refinement, manual save):

- Strip markdown fences; reject empty output.
- Parse JSX (e.g., `@babel/parser` with JSX, or equivalent parser chosen at implementation time) to confirm a syntactically valid module with a default export (`App`).
- Allow imports only from `react`, `react-dom`, and `lucide-react`. Reject all other packages and relative imports.
- Reject known network/escape APIs: `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator.sendBeacon`, `eval`, `Function`, dynamic `import()`, `window.open`, `document.cookie`, `top`/`parent` access, and external resource URLs (e.g., `http(s)://` values used as resource sources/styles).
- Reject placeholder/truncation patterns (`// ... rest of code`, TODO stubs that break JSX) — structural parsing catches most; add explicit checks for common elision comments.
- Generation/refinement: on failure, retry once with the validation error appended, then surface a safe user-facing error and leave stored code untouched. Manual PATCH: return 422-style invalid-code error and keep previous code.
- The gate is intentionally allowlist-based and conservative; generated mocks should need nothing beyond React, Tailwind classes, and Lucide icons. Expand only deliberately.

### D4: Security — origin boundary plus code gate

- Generated code executes **only** inside Sandpack's preview iframe. Default hosted Sandpack loads the bundler from `*.codesandbox.io`, a different origin from the app; `allow-same-origin` in Sandpack's iframe therefore refers to the bundler origin, not the app origin. Generated code cannot read the app's DOM/localStorage (where the BYOK key lives) or cookies.
- **Hard constraint:** never serve the preview bundler from the app's own origin — use the hosted bundler or a self-hosted one on a separate origin/subdomain. Its iframe uses `allow-scripts` + `allow-same-origin`; same-origin hosting would expose the app origin and BYOK localStorage to generated code.
- Never pass the BYOK key, request headers, cookies, or other secrets into preview files/options/messages. `<MockPreview>` receives only code plus fixed dependency/config. Do not trust sandbox postMessage payloads for security decisions.
- Do not execute generated code in the app origin (no `eval`, `Function`, `dangerouslySetInnerHTML`, or raw HTML injection in React components); the code panel shows code as text only.
- Keep the public share page in the same isolated preview, add a small "Prototype — runs in a sandbox" notice, and avoid permissive CORS on API routes. Optionally require JSON content type on mutating API routes to prevent simple cross-origin POSTs.
- Sandpack's default iframe sets broad permissions (`allow-forms`, `allow-modals`, `allow-popups`, `allow-presentation`, `allow-downloads`, `allow-pointer-lock`, and a wide `allow=` list including camera/mic/geolocation/clipboard) and does not expose a sandbox override through preset options. We accept the default sandbox plus the static code gate for this personal tool and document the residual risk; tightening the iframe flags (custom iframe/client integration or post-mount adjustment) is optional hardening, not required for this change.
- Share links run stored LLM code in visitors' browsers: keep them shareable only with trusted people, keep the slug unguessable, and treat projects as untrusted content.

### D5: Data model and routes

- **Projects table** becomes the whole model:

  `projects(id, name, prompt, code, share_slug unique nullable, created_at, updated_at)`

  Remove `pages`, `generations`, and `proposals` tables, `archetypes.ts`, `page-name.ts`, `intent.ts`, and `lib/preview/runtime.ts` (`page://` protocol).
- **Editor routes (shape):**
  - `POST /api/projects/generate` (SSE): body `{ prompt }` → validate, generate, run code gate with retry, create project, stream `status`, `project`/`code`, `error`, `done`. Used by the new-mock flow.
  - `POST /api/projects/[id]/refine` (SSE): body `{ message }` → generate from prompt + current saved code, gate/retry, update `projects.code`, stream `status`, `code`, `error`, `done`.
  - `PATCH /api/projects/[id]`: accepts `{ name?, code? }`; code path runs the code gate before saving. (Rename behavior unchanged.)
  - `POST/DELETE /api/projects/[id]/share`: unchanged.
  - Remove `/api/generations`, `/api/projects/from-proposal`, and all `/api/projects/[id]/pages/**` routes/helpers.
- `GET /api/projects` and home listing stay as-is (page count disappears; list shows name, updated time, shared badge).
- Share page `app/p/[slug]/page.tsx` loads project by slug and renders the interactive player with code embedded server-side (like today's player); revoking clears `share_slug` as before.

### D6: UI changes

- `/new` (or inline new-mock flow): prompt textarea → "Generate mock" → status via SSE → create project → open `/project/[id]`. No pick grid, no per-variant retry cards.
- Editor: chat pane + live interactive preview side by side, one code panel toggle (React code editor textarea; save runs code gate), Reset flow button (remount preview with a new key — resets `useState` without touching stored code), share controls unchanged. Remove page tabs, missing-page creation UI, and "add page" form.
- Share player: header with project name, "Prototype — runs in a sandbox" note, and the `<MockPreview>` player filling the viewport; no API calls.
- Settings UI unchanged.

### D7: Preview stub mode and testing strategy

- `<MockPreview>` is the single boundary around Sandpack. Pages read a server-side env flag (e.g., `MOCKABLE_PREVIEW=stub`) and pass a `mode` prop to the client component, avoiding `NEXT_PUBLIC_*` build-time inlining issues. Stub mode renders a deterministic marker containing the code (and no bundler/network).
- **Unit tests (Vitest, node):** prompt builders; code gate (accepts React + lucide, rejects network APIs, escape APIs, disallowed imports, placeholders); DB queries for the new schema; deterministic `lib/llm/mock.ts` returning a stateful React component (e.g., button changes screen).
- **API route tests:** mock `@/lib/llm/generate`; assert SSE event order (`status` → `code`/`error` → `done`), retry-once-on-invalid, failure leaving stored code intact, BYOK header validation, project generate/refine/PATCH code/share/revoke.
- **Component tests (jsdom):** mock the `<MockPreview>` component boundary and `@/lib/llm-client`; test editor chat, code panel save/error, reset remount, share controls, new-mock flow, settings notice.
- **Default Playwright E2E:** `MOCKABLE_LLM=mock` and `MOCKABLE_PREVIEW=stub` in the webServer env; cover prompt→generated mock→refine→manual edit→reset→share→revoke offline with zero external network.
- **Optional real-Sandpack smoke test:** separate script (`npm run test:e2e:sandpack`) using a real browser against the real preview to validate CDN/bundler/lucide/Tailwind wiring and one share link. Requires internet; not part of `npm run check` or default E2E.

### D8: Dependencies and configuration

- Add `@codesandbox/sandpack-react` to dependencies; add a JSX/JS parser dependency for the code gate (e.g., `@babel/parser`). Pin the `lucide-react` version served in the Sandpack dependency map.
- Add optional env var for a custom bundler URL (documented in `example.env`; default unset uses the hosted bundler). No server-side LLM key is introduced.
- Update `AGENTS.md`/design notes: retire "mocks are script-free self-contained HTML", update sandbox rule to "generated React code runs only in isolated Sandpack preview; code gate and origin boundary required", keep BYOK/portability/SQL/non-blocking rules.

### D9: Styling

App chrome stays Tailwind. Generated mocks use Tailwind utility classes and `lucide-react` inside the preview; the old two-world "no external dependencies, inline CSS only" rule is retired. Tailwind browser build and dependency loading are centralized in the Sandpack config.

## Risks / Trade-offs

- [Sandpack CDN/network dependency; share links no longer self-contained] → documented; default hosted bundler accepted for now; `bundlerURL` and centralized preview config allow self-hosting on a separate origin later.
- [Generated code often fails to compile or hits gate] → prompt rules + parse/AST validation + one retry; Sandpack error overlay plus manual code panel as fallback; allowlist deliberately small but expandable.
- [Malicious or prompt-injected code in shared links] → cross-origin sandbox + static code gate blocking network/escape APIs; no app secrets in preview; share only with trusted viewers; "Prototype" notice. Residual risk from Sandpack's broad default iframe permissions is accepted and documented.
- [Same-origin self-hosting would expose BYOK key/localStorage] → explicit requirement/guardrail: never serve preview bundler from app origin; verify in config/tests/docs.
- [Single-file component size limits / long flows hit token limits] → prompt asks for concise single-file flow with key screens; retry/error guidance; multi-file remains out of scope.
- [Losing existing HTML projects on migration] → single-user personal tool; old data stays in archived change history/backups; migration drops legacy tables. Export old HTML before upgrading if needed.
- [Tab freeze/resource abuse from generated code] → iframe can still run heavy loops; Reset flow remounts preview and Sandpack shows error overlay; user can edit/delete project.
- [Non-streaming code generation feels slower than token streaming] → SSE status events; preview updates only on validated complete code (avoids compile-error noise).

## Migration Plan

1. Add dependencies, new schema migration (create new `projects` with `code`, drop `pages`/`generations`/`proposals`; existing legacy HTML projects are not migrated — recreate mock from prompt).
2. Replace LLM prompts/validation/mock generator; add preview config/component and routes; simplify editor/share/new-mock UI; remove page/proposal code.
3. Update tests to stub preview mode; add optional real-Sandpack smoke script; update `AGENTS.md` and `example.env`.
4. Deploy: `npm install`, `npm run db:migrate`, `npm run build && npm start`. Rollback: `git revert`, restore the pre-migration SQLite backup (old tables intact there).
