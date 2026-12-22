# Spec Delta

## MODIFIED Requirements

### Requirement: Interactive flow player for viewers
Opening a share link SHALL render the project's interactive React flow mock in an isolated preview, letting the viewer interact with its screens, controls, and states, without logging in.

#### Scenario: Teammate walks the flow
- **WHEN** a person opens the share link
- **THEN** the mock renders and interactions move between its screens and states

#### Scenario: Shared player enforces preview isolation
- **WHEN** a viewer opens a share link
- **THEN** the mock runs in the isolated preview with the preview code gate and without application secrets

### Requirement: Shared link serves the current state of the flow
The shared prototype SHALL always serve the project's current mock code, with no snapshot or version selection.

#### Scenario: Edits are reflected
- **WHEN** the owner refines or edits the mock after sharing
- **THEN** opening the share link shows the updated interactive mock
