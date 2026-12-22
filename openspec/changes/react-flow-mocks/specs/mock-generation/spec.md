# Spec Delta

## REMOVED Requirements

### Requirement: Generate five layout-divergent proposals from one prompt
**Reason**: The product now generates a single interactive React flow mock per prompt instead of five layout-divergent HTML entry screens.
**Migration**: Prompts now go directly to one interactive mock; there are no proposal variants to choose from.

### Requirement: Proposals are self-contained testable pages
**Reason**: Static self-contained HTML pages are replaced by interactive React components rendered in a sandboxed preview with its own code gate and dependency rules.
**Migration**: Preview safety and allowed dependencies are now defined by the `interactive-flow-preview` capability.

### Requirement: Proposals are presented as live previews for comparison
**Reason**: The five-proposal pick grid is removed in favour of a single interactive mock opened directly in the editor.
**Migration**: Use the editor preview and chat refinement to explore alternatives.

### Requirement: Picking a proposal creates the project
**Reason**: There is no proposal selection step; a successful prompt generation creates the project directly.
**Migration**: Submitting a prompt now creates the project and opens the editor after generation succeeds.

## ADDED Requirements

### Requirement: Generate one interactive React flow mock from one prompt
The system SHALL generate one self-contained React flow mock from the user's natural-language app description: a single component that switches screens and UI states via component state, uses realistic hardcoded data, and includes loading, empty, and error states where relevant.

#### Scenario: Prompt produces an interactive mock
- **WHEN** the user submits a natural-language app description
- **THEN** the system generates a single React component implementing the described flow with interactive controls

#### Scenario: Interactions drive the flow
- **WHEN** the user clicks buttons, tabs, or links inside the mock
- **THEN** the mock transitions between screens, modals, and UI states without reloading the preview

#### Scenario: Edge states are represented
- **WHEN** the mock includes data-driven or asynchronous content
- **THEN** it includes realistic loading, empty, and error states that can be exercised

### Requirement: Generated code is complete and validated before applying
The system SHALL require generated code to be complete runnable JSX with no placeholder or omitted sections, validate it against the preview code gate, retry once with the validation error when invalid, and report an actionable error without saving or running invalid code.

#### Scenario: Incomplete or invalid output is retried
- **WHEN** the model returns placeholder, truncated, or code-gate-violating output
- **THEN** the system retries once with the validation error included in the prompt

#### Scenario: Validation failure surfaces an error
- **WHEN** the output still fails validation after the retry
- **THEN** the user sees an actionable error and no invalid code is saved or executed

#### Scenario: Valid output is applied
- **WHEN** the generated code passes validation
- **THEN** it is stored on the project and rendered in the editor preview

### Requirement: Prompt creates a project and opens the editor
The system SHALL create a new project from a successful generation, storing the original prompt and generated code, and take the user to the editing view for that project.

#### Scenario: Successful generation creates the project
- **WHEN** generation succeeds for a prompt
- **THEN** a project is created with the prompt and generated code, and the editor opens for that project
