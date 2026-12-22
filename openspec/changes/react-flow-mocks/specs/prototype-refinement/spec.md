# Spec Delta

## MODIFIED Requirements

### Requirement: Chat and live preview side by side
The editor SHALL show a chat pane and a live interactive preview of the project's mock side by side, and the preview SHALL reflect the current saved code and allow the user to click through its screens and states.

#### Scenario: Edit updates the preview
- **WHEN** the mock code changes via chat or direct edit
- **THEN** the live preview re-renders the updated mock

#### Scenario: Preview is interactive
- **WHEN** the user clicks controls inside the preview
- **THEN** the mock transitions between screens, modals, and UI states as implemented

### Requirement: Natural-language page refinement
The system SHALL update the project's React flow mock code based on a user's natural-language request, using the current saved code as the baseline, preserving interactivity and preview code-gate rules, and show the updated result in the preview.

#### Scenario: Requested change is applied
- **WHEN** the user sends a chat message describing a change
- **THEN** the mock code is updated to match the request and the preview refreshes

#### Scenario: Refinement builds on the latest saved code
- **WHEN** the user manually edits the code and then sends a chat message
- **THEN** the refinement uses the saved edited code as its baseline

#### Scenario: Refinement keeps the mock interactive
- **WHEN** the user asks to add or change a screen, step, or state
- **THEN** the resulting mock keeps working state transitions and interactive controls

## REMOVED Requirements

### Requirement: Direct HTML/CSS editing
**Reason**: The mock is now a single React component rather than an HTML/CSS page, so the code panel edits the React component code instead.
**Migration**: Use the code panel to edit the project's React code directly.

### Requirement: Multi-page flow navigation
**Reason**: Screens are now switched by component state inside a single React mock rather than separate HTML pages linked with `page://` navigation.
**Migration**: Navigate between screens by interacting with the mock's controls in the preview.

### Requirement: Growing the flow with new pages
**Reason**: The single React component contains all screens; chat refinement adds or edits screens within that component instead of creating separate page records.
**Migration**: Ask chat to add or change screens inside the existing mock.

## ADDED Requirements

### Requirement: Direct React code editing
The editor SHALL provide a code panel where the user can view and edit the mock's React component code, save it directly, and see the preview refresh; saved edits SHALL pass the preview code gate.

#### Scenario: Manual code edit persists
- **WHEN** the user edits the mock's React code in the code panel and saves valid code
- **THEN** the project code is updated and the preview re-renders

#### Scenario: Invalid manual code is rejected
- **WHEN** the user saves code that violates the preview code gate
- **THEN** the save fails with a clear error, the previous code is kept, and the preview is unchanged

### Requirement: Failed refinement preserves the current mock
If a refinement request fails because the model errors or its output fails validation, the system SHALL leave the previously saved mock code unchanged and show an actionable error.

#### Scenario: Failed refinement leaves the mock intact
- **WHEN** a chat refinement fails or returns invalid code after retry
- **THEN** the stored mock code is unchanged and the user sees an actionable error
