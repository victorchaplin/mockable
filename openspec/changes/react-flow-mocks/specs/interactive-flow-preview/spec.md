# Spec Delta

## Purpose

Executes generated single-file React flow mocks safely in an isolated browser preview, enforcing allowed imports and blocking network or escape APIs, with configurable bundler hosting and state reset.

## ADDED Requirements

### Requirement: Generated mocks execute in an isolated preview
The system SHALL execute generated mock code only in a sandboxed preview isolated from the application's origin, DOM, storage, and credentials.

#### Scenario: Preview cannot access application storage or credentials
- **WHEN** generated mock code runs in the preview
- **THEN** it cannot read the application's browser storage, cookies, or configured LLM API key

#### Scenario: Preview cannot access application DOM
- **WHEN** generated mock code runs in the preview
- **THEN** it cannot read or modify the application's DOM

### Requirement: Generated code is gated before execution
The system SHALL validate generated mock code before running it, requiring a single default-exported React `App` component; allowing imports only from `react`, `react-dom`, and `lucide-react`; and rejecting network or escape APIs (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`, `eval`, `Function`, dynamic `import()`, `window.open`, `document.cookie`, and `top`/`parent` access) and external resource URLs.

#### Scenario: Valid component with icons passes
- **WHEN** generated code imports from `react` and `lucide-react`, exports `App` as default, and uses only allowed APIs
- **THEN** it passes the gate and runs in the preview

#### Scenario: Network API is rejected
- **WHEN** generated code calls `fetch`, `XMLHttpRequest`, or another blocked network API
- **THEN** it is rejected and never executed, and the user sees an actionable error

#### Scenario: Disallowed import is rejected
- **WHEN** generated code imports a package other than `react`, `react-dom`, or `lucide-react`
- **THEN** it is rejected and never executed

### Requirement: Preview bundler is configurable and never same-origin
The system SHALL allow the preview bundler source to be configured, defaulting to the hosted Sandpack bundler, and SHALL NOT serve the preview bundler from the application's own origin.

#### Scenario: Default bundler is used
- **WHEN** no custom bundler URL is configured
- **THEN** previews load from the default hosted bundler

#### Scenario: Self-hosted bundler uses a separate origin
- **WHEN** a custom bundler URL is configured
- **THEN** previews load that bundler, which must not share the application's origin

### Requirement: Preview format allows only approved dependencies
The system SHALL provide generated mocks with Tailwind CSS styling and `lucide-react` icons without requiring the user to configure packages.

#### Scenario: Tailwind classes and Lucide icons render
- **WHEN** a generated mock uses Tailwind utility classes and imports Lucide icons
- **THEN** the preview renders styled UI with the icons shown

### Requirement: Reset flow restores the initial mock state
The system SHALL provide a Reset flow action in the editor preview that returns the running mock to its initial screen and state without regenerating or changing its stored code.

#### Scenario: Reset after navigating
- **WHEN** the user has clicked through screens or opened a modal in the preview and activates Reset flow
- **THEN** the preview returns to the mock's initial screen and state and the stored code is unchanged

### Requirement: Application secrets never enter the preview
The system SHALL NOT pass the user's API key, request headers, cookies, or other application secrets into preview files, messages, or configuration.

#### Scenario: Preview receives only mock code
- **WHEN** a mock is rendered in the preview
- **THEN** the only project data provided to the preview is the generated mock code and allowed preview configuration
