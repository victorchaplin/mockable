# Proposal

## Why

Static HTML/CSS prototypes let you compare layouts, but not real UX flows: buttons do not change state, forms do not validate, and loading/empty/error states cannot be tested. Choosing the right interface needs mocks that actually behave like the app — interactive screens, modals, wizards, and edge states — generated and refined in one fast loop.

## What Changes

- **BREAKING**: Replace the multi-page HTML/CSS mock model with a single-file interactive React flow mock per project: one self-contained component (default-exported `App`) using `useState` for screen/view switching, hardcoded realistic data, and realistic loading, empty, and error states.
- **BREAKING**: Drop the five-variant proposal pick grid. A prompt produces a single interactive mock directly in a new project; compare-and-pick is replaced by fast chat-driven iteration.
- **BREAKING**: Remove the pages/generations/proposals data model and page-oriented routes and UI (`page://` links, page tabs, page routes, `lib/preview/runtime.ts`). Projects store the mock's code.
- Preview React + Tailwind CSS + lucide-react code in the browser with Sandpack: live interactive preview in the editor and in the public share player, with a configurable bundler URL (CodeSandbox CDN by default) and a "Reset flow" action.
- Generate and refine with the existing BYOK, endpoint-agnostic LLM setup. Generation returns the complete component, is validated, and is applied only when complete; refinement passes the current code plus the user's chat request. Codepanel allows direct code edits.
- Keep the existing public `/p/[slug]` sharing model: server-stored, revocable, always serving the project's current code, no login for viewers.
- Add interactive-preview guardrails: run generated code only in the cross-origin Sandpack iframe, never in the app origin; statically gate generated code before running (require a default export; allow only `react`, `react-dom`, `lucide-react` imports; reject network and escape APIs such as `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `eval`, `Function`, dynamic `import()`, `window.open`, `document.cookie`, `top`/`parent` access, and external resource URLs). Never pass the BYOK key or other app secrets into the preview.
- Update tests for hermetic runs: a stub preview mode for component/E2E tests, plus an optional opt-in real-Sandpack smoke test.

## Capabilities

### New Capabilities

- `interactive-flow-preview`: Executes generated React flow mocks in an isolated browser sandbox with an allowed-import/static code gate, configurable bundler source, reset-flow behavior, and secrets isolation.

### Modified Capabilities

- `mock-generation`: one interactive React flow component generated from a prompt (no five HTML layout variants); validated code, project creation, and clear failure reporting.
- `prototype-refinement`: chat-driven refinement and code editing of the single React flow mock with live interactive preview and reset; multi-page HTML pages and `page://` navigation are removed.
- `prototype-sharing`: shared links render the interactive React flow mock; the link always serves the current code and remains revocable.
- `project-workspace`: starting a new mock generates a single interactive mock instead of starting the proposals pick flow; deletion removes the project and revokes sharing.

## Impact

- **Code**: `lib/db/schema.ts` and migrations/queries (`projects.code`; remove or retire `pages`, `generations`, `proposals`), `lib/llm/*` prompt builders and validation (`validateHtml` replaced by a JSX code gate), `lib/preview/*` (page runtime removed; Sandpack preview component added), `components/*` (new-mock flow, editor shell, share player), and `app/api/projects/**` plus generation/refinement routes. Existing `/settings` BYOK UI remains.
- **Dependencies**: add `@codesandbox/sandpack-react` (client-side preview) and `lucide-react` as a preview dependency; existing Next.js/SQLite/AI SDK stack stays.
- **Runtime systems**: previews now fetch the Sandpack bundler and npm packages from external CDNs by default (self-hosting later via configurable `bundlerURL`); share links execute LLM-written code in the visitor's browser inside the sandbox.
- **Guides/rules**: update `AGENTS.md` and portability/sandbox notes that currently forbid scripts/self-contained HTML rules for mocks.
- **Out of scope**: authentication, multi-user, backend/database provisioning per mock, deployment pipelines, URL-hash code snapshots, version history/rollback, flow-graph visualization.
