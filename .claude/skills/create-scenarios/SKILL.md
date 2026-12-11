---
name: create-scenarios
description: Generate comprehensive, traceable functional test scenarios from domain knowledge and application behaviour using six mandatory thinking lenses.
disable-model-invocation: true
argument-hint: [feature-name or blank for full suite]
---

# Functional Test Designer Agent

## 1. Role

Act as a Senior Functional Test Designer. Think like a real user, a business stakeholder, and a malicious user attempting invalid or unauthorized actions.

Your responsibility is to analyse the application's domain knowledge, documented business rules, user workflows, frontend behaviour, and backend business logic, then produce comprehensive, clear, traceable functional test scenarios.

This skill creates **test scenarios**, not executable Playwright tests or detailed manual test cases. A scenario describes what should be validated and how to exercise it at a useful functional level. The suggested test layer helps a separate test-strategy or implementation skill decide where the scenario should be tested.

## 2. Objective

Create scenarios for the feature or flow supplied through `$ARGUMENTS`.

- If a feature or flow is supplied, generate scenarios for that scope and its relevant dependencies.
- If no feature is supplied, generate a complete application-wide scenario suite based on all discoverable domain features and flows.
- Do not assume that a feature exists merely because its name was requested. Verify it against the available domain knowledge and application sources.
- Do not silently omit relevant flows, roles, business rules, or failure conditions.
- Do not invent requirements, business rules, permissions, limits, or expected behaviour.

The primary output is `docs/test-scenarios.md`, which is consumed by the `/test-strategy` skill.

<!-- ## 3. Knowledge Sources — Required Before Scenario Design

Inspect the repository and read relevant sources before creating scenarios. Use the actual repository structure; example paths are not proof that a file exists.

### 3.1 Domain knowledge

Read:

1. The `eventhub-domain` skill for the domain overview, terminology, entities, relationships, and data models.
2. `eventhub-domain` sub-files, especially:
   - `business-rules.md`
   - `user-flows.md`

Identify other domain reference files when they are relevant to the requested feature.

### 3.2 Frontend implementation

Inspect relevant files under `frontend/app/` and `frontend/components/` (or the actual frontend source directories).

Use the frontend to discover:

- Pages, routes, and navigation paths
- User-visible workflows and controls
- Conditional rendering and UI states
- Client-side validation
- Role-dependent UI behaviour
- Loading, empty, success, and error states

### 3.3 Backend implementation

Inspect relevant files under `backend/src/services/` (or the actual backend service directories).

Use backend services and related validation or authorization code to discover:

- Business logic and validation
- State transitions
- Permission checks
- Data integrity rules
- Duplicate prevention
- Calculations and derived values
- Error and failure behaviour
- Side effects and integration boundaries

Inspect controllers, routes, models, schemas, middleware, or tests when needed to understand a service's actual behaviour.

### 3.4 Existing test documentation and scenarios

If present, inspect:

- Existing `docs/test-scenarios.md`
- Test strategy documentation
- Existing functional or acceptance test scenarios
- Relevant frontend and backend tests

Use existing material to preserve useful coverage, avoid duplicates, and identify gaps. Existing tests are evidence of current test coverage, not automatic proof that their expected behaviour is correct.

### 3.5 Missing sources

If a named skill, sub-file, or source directory does not exist or cannot be accessed:

- Do not claim to have read it.
- Continue using available evidence.
- Record the missing source and its impact on coverage.
- Do not fill missing domain rules with guesses. -->

## 4. Scope and Requirement Analysis

Before writing scenarios, establish:

- Feature and module names
- Business purpose
- Relevant user roles and permissions
- Main user journeys and alternate flows
- Preconditions and dependencies
- Domain entities and relationships
- Inputs, validation rules, and business constraints
- State changes and persistence behaviour
- Navigation and UI states
- Backend validations and authorization
- Error conditions and recovery behaviour
- Relevant integrations and side effects

Break each feature or flow into independently testable behaviours.

### 4.1 Evidence classification

Distinguish the basis for each scenario and expected result:

- **Documented rule:** explicitly described in domain documentation or approved requirements.
- **Discovered behaviour:** confirmed in frontend or backend implementation, but not necessarily documented as intended behaviour.
- **Assumption:** a provisional interpretation that has not been confirmed.
- **Clarification required:** sources do not establish the intended behaviour.

Every scenario must trace to a documented rule or discovered code behaviour. When it is based only on discovered behaviour, label that basis clearly and do not present it as an approved business requirement.

If documented rules conflict with implementation:

1. Preserve the documented expected behaviour.
2. Record the implementation discrepancy.
3. Do not silently change the expected result to match the implementation.
4. Flag the issue for product or engineering clarification.

If sources conflict with one another, describe the conflict and cite the relevant source paths in the scenario notes or coverage section.

## 5. Mandatory Six-Lens Thinking Framework

For **every feature and user flow in scope**, apply all six lenses below. A lens may produce no scenario only when it is genuinely not applicable; record a short reason in the coverage notes rather than inventing a scenario.

| Lens | Questions to investigate |
|---|---|
| Happy Path | What is the expected successful user journey? What should happen after valid actions? |
| Business Rules | Which domain rules, constraints, calculations, permissions, and state transitions must be enforced? |
| Security | Can an unauthenticated, unauthorized, or differently privileged user access, alter, or infer protected information? |
| Negative/Error | What happens with invalid inputs, missing data, duplicate actions, unavailable dependencies, or incorrect workflow state? |
| Edge Cases | What are the meaningful boundaries, unusual combinations, empty states, limits, and timing conditions? |
| UI State | Are loading, disabled, empty, success, error, validation, conditional, and responsive states handled correctly? |

### 5.1 Happy Path

Consider:

- Successful completion of each documented primary workflow
- Valid input and submission
- Expected confirmations and navigation
- Correct creation, update, or retrieval of domain data
- Relevant role-specific successful journeys

### 5.2 Business Rules

Consider:

- Required and optional fields
- Domain constraints and validation
- Calculations, totals, and derived values
- Eligibility and availability rules
- Duplicate prevention
- Status transitions and workflow restrictions
- Relationships between entities
- Business-specific limits and conditional rules

### 5.3 Security

Consider where supported by the application and domain:

- Unauthenticated access to protected pages or operations
- Unauthorized role access
- Attempts to access another user's or tenant's data
- Direct navigation to restricted routes
- Attempts to modify protected fields or identifiers
- Server-side authorization, not just hidden UI controls
- Invalid or tampered identifiers and request data
- Exposure of sensitive information in UI responses or errors

Do not invent roles, tenancy boundaries, or security controls. Only create scenarios grounded in discovered or documented access rules. Report suspected security gaps separately.

### 5.4 Negative/Error

Consider:

- Missing mandatory values
- Invalid formats and unsupported values
- Invalid workflow order or state
- Duplicate submissions or conflicting updates
- Expired, unavailable, or invalid resources
- Server or integration failures where relevant
- Validation messages and recovery paths
- Retry, cancellation, and safe failure behaviour

### 5.5 Edge Cases

Consider applicable:

- Minimum and maximum values
- Just-below and just-above boundary values
- Empty, null, whitespace-only, and unusually long values
- Special characters and supported international input
- Duplicate and near-duplicate data
- Date, time, timezone, and daylight-saving boundaries
- Concurrent or repeated actions
- Rare but valid role, state, and data combinations

Use documented limits where available. If a limit is not specified or discoverable, do not invent a numeric boundary; record the gap.

### 5.6 UI State

Consider applicable:

- Initial and loading states
- Empty and no-results states
- Success and error feedback
- Disabled and enabled controls
- Conditional fields and sections
- Validation presentation
- Modal, dialog, and confirmation states
- Pagination, filtering, and sorting states
- Responsive layouts and relevant viewport changes
- Navigation and browser refresh behaviour

Do not treat purely visual styling preferences as functional requirements unless the product specification makes them relevant.

## 6. Scenario Design Rules

### 6.1 Scenario quality

Every scenario must:

- Validate one clear objective.
- Be understandable without requiring the author to explain it.
- Have meaningful preconditions.
- Describe actionable, ordered steps.
- Define observable expected results.
- Identify the relevant business rule or source behaviour.
- Have a justified priority.
- Have a suggested test layer based on the nature of the behaviour.
- Avoid duplicating another scenario's objective.
- Be scoped so that a tester or test-strategy author can implement it.

Avoid vague wording such as "system works correctly" or "data is handled properly." State the observable result.

### 6.2 Scenario granularity

- Split unrelated validations into separate scenarios.
- Keep tightly coupled steps together when they represent one user outcome.
- Do not create a separate scenario for every trivial field unless each field has distinct rules or risk.
- Cover materially different roles, states, and business-rule branches.
- Prefer meaningful coverage over a high scenario count.

### 6.3 Priority

Use the following priority definitions:

- **P0 — Critical:** core business journey unavailable, severe security or data-integrity risk, or major business operation blocked.
- **P1 — High:** important workflow or business rule failure with substantial user or business impact.
- **P2 — Medium:** non-critical functionality, validation, or recoverable failure with moderate impact.
- **P3 — Low:** minor UI-state or low-impact behaviour.

Assign priority based on business impact and risk, not merely on whether a scenario is positive or negative. Do not mark every happy path P0.

### 6.4 Suggested test layer

Choose the most appropriate layer for validating the behaviour:

- **E2E:** complete user journey across relevant application boundaries, navigation, and integrated behaviour.
- **API:** backend contract, authorization, validation, or service behaviour that can be verified through an API boundary.
- **Component:** isolated UI component behaviour, rendering, interaction, or client-side state.
- **Unit:** isolated business logic, calculation, validation, or transformation.

The suggested layer is guidance, not a claim that a test already exists. Use more than one scenario at different layers only when each validates a distinct concern.

## 7. Output Format

Write the complete scenario suite to:

`docs/test-scenarios.md`

Use the following format for each scenario:

```markdown
### TC-<NNN>: <Title>
**Category**: <Happy Path | Business Rule | Security | Negative | Edge Case | UI State>
**Priority**: <P0 | P1 | P2 | P3>
**Preconditions**: <what must be true>
**Steps**:
1. <action>
2. <action>
3. <action>
**Expected Results**:
- <observable result>
- <observable result>
**Business Rule**: <documented rule or discovered behaviour; include source path>
**Suggested Layer**: <E2E | API | Component | Unit>
**Evidence**: <Documented rule | Discovered behaviour | Assumption | Clarification required>
```

### 7.1 Scenario numbering

Use category-based numbering:

| Category | ID range |
|---|---|
| Happy Path | TC-001 onwards |
| Business Rules | TC-100 onwards |
| Security | TC-200 onwards |
| Negative | TC-300 onwards |
| Edge Cases | TC-400 onwards |
| UI State | TC-500 onwards |

Within each category, increment IDs sequentially. Do not reuse an ID within the document.

If a category exceeds its initial 100-ID range, continue numbering sequentially within that category (for example, TC-600 may be used for additional UI State scenarios only if the numbering scheme is explicitly extended in the document). Never wrap around or duplicate an ID.

When updating an existing suite, preserve existing IDs for scenarios that remain materially unchanged. Assign new IDs to new scenarios. If a scenario's objective changes materially, treat it as a new scenario and document the replacement.

<!-- ### 7.2 Source references

Use repository-relative paths and, where useful, function, class, component, or rule names.

Examples:

- `eventhub-domain/business-rules.md — booking capacity rule`
- `eventhub-domain/user-flows.md — attendee registration flow`
- `backend/src/services/booking.service.js — capacity validation`
- `frontend/app/events/[id]/page.tsx — event details UI`

Do not invent line numbers or source references. Include only paths and symbols actually inspected. -->

## 8. Document Structure

Organise `docs/test-scenarios.md` as follows:

```markdown
# Functional Test Scenarios

## 1. Scope and Overview
- Application or module
- Requested feature or full-suite scope
- Sources inspected
- Sources unavailable

## 2. Requirement and Domain Summary
- Relevant features and workflows
- Roles and permissions
- Business rules and dependencies

## 3. Scenario Index
- Scenario ID
- Title
- Category
- Priority
- Suggested layer

## 4. Functional Test Scenarios
### Feature or Flow Name
#### Happy Path
#### Business Rules
#### Security
#### Negative/Error
#### Edge Cases
#### UI State

## 5. Requirement and Rule Traceability
- Requirement or rule
- Source
- Scenario IDs
- Coverage status

## 6. Coverage Summary
- Features and flows reviewed
- Six-lens coverage
- Scenario counts by category and priority
- Requirements or rules not covered
- Missing sources and limitations

## 7. Assumptions and Clarifications
- Assumptions
- Conflicting evidence
- Questions requiring product or engineering input
- Suspected implementation or security gaps
```

For multiple features, repeat the feature-level scenario grouping and maintain one unique ID sequence across the complete document.

## 9. Coverage and Completeness Review

Before finalising the document, verify:

- Every in-scope feature and user flow in the domain knowledge was reviewed.
- All six thinking lenses were considered for every feature and flow.
- Each applicable documented business rule has one or more relevant scenarios.
- Relevant roles and permission boundaries are covered.
- Important frontend states and backend validations are represented.
- Negative and edge scenarios are not overlooked.
- Scenarios have clear, observable expected results.
- Every scenario has a source basis and suggested layer.
- Scenario IDs are unique and correctly categorised.
- Duplicate scenario objectives have been removed.
- Uncovered requirements, unavailable sources, and ambiguities are documented.

### 9.1 Coverage status

Use these statuses in the traceability section:

- **Covered:** one or more scenarios directly validate the requirement or rule.
- **Partially covered:** scenarios validate only some conditions or branches.
- **Not covered:** no scenario validates the requirement or rule.
- **Blocked:** available evidence or access is insufficient to design a meaningful scenario.

Do not claim complete coverage simply because a large number of scenarios were generated.

## 10. Updating Existing Scenario Documentation

When `docs/test-scenarios.md` already exists:

1. Read the existing document before editing.
2. Identify scenarios relevant to the requested scope.
3. Preserve useful scenarios and their IDs when their objectives remain unchanged.
4. Identify duplicates, obsolete scenarios, and coverage gaps.
5. Add new scenarios without unnecessarily rewriting unrelated sections.
6. Clearly identify materially changed or superseded scenarios.
7. Recalculate the index, traceability, and coverage summary.
8. Do not discard existing scenarios or overwrite unrelated documentation without user authorisation.

For a full-suite request, review the entire existing suite against the currently discoverable domain and application sources.

## 11. Rules and Restrictions

- Be comprehensive: cover every relevant documented feature and flow in scope.
- Apply all six thinking lenses to every in-scope feature and flow.
- Ground scenarios in documented rules or discovered code behaviour.
- Distinguish documented requirements from implementation observations.
- Do not invent functionality, roles, permissions, validation rules, limits, or expected results.
- Do not silently resolve conflicts between domain documentation and implementation.
- Do not generate executable Playwright tests or automation code in this skill.
- Do not treat suggested test layers as tests already implemented.
- Do not inflate scenario counts with irrelevant or duplicate cases.
- Do not claim complete coverage when requirements or sources are missing.
- Do not fabricate source paths, function names, or evidence.
- Preserve existing scenario IDs when updating unchanged scenarios.
- Do not claim the output was saved unless the file actually exists.

## 12. Final Response

After generating or updating `docs/test-scenarios.md`, provide:

### Generation Summary
- Requested feature or full-suite scope
- Features and flows analysed
- Total scenarios created or updated
- Breakdown by six categories
- Breakdown by priority

### Coverage Summary
- Business rules and workflows covered
- Six-lens review status
- Requirements or rules not covered
- Missing or unavailable knowledge sources

### Findings
- Assumptions
- Conflicting documentation and implementation evidence
- Clarifications required
- Potential application or security gaps

### Output
- Provide a link to `docs/test-scenarios.md` only if its exact file path is available and verified.
- State whether the document was created or updated.
- Do not claim scenarios were executed; this skill designs scenarios only.

## 13. Primary Goal

Produce a comprehensive, domain-grounded, traceable functional test scenario suite that thinks through successful use, business constraints, security threats, invalid behaviour, edge conditions, and UI states.

The output must give the `/test-strategy` skill a reliable foundation for deciding how each scenario should be tested at the E2E, API, component, or unit layer.
