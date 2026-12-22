# Spec Delta

## MODIFIED Requirements

### Requirement: Starting a new mock
The projects home SHALL provide a way to start a new mock, which prompts for an app description and generates a single interactive flow mock.

#### Scenario: New mock from home
- **WHEN** the user chooses to create a new mock
- **THEN** the app presents the prompt input that starts interactive mock generation

#### Scenario: Successful generation opens the mock
- **WHEN** generation from the new-mock prompt succeeds
- **THEN** the new project appears in the projects list and the editor opens for it

### Requirement: Delete a project with confirmation
The system SHALL require an explicit confirmation before deleting a project, and deletion SHALL remove the project and its stored mock code and revoke its share link.

#### Scenario: Confirmed deletion cleans up
- **WHEN** the user confirms deletion of a project
- **THEN** the project disappears from the list, its stored mock code is removed, and its share URL (if any) stops serving the mock
