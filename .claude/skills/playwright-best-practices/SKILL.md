---
name: playwright-best-practices
description: Playwright E2E test automation standards for the EventHub TypeScript project — locator strategy, assertion patterns, test structure, Page Object Model, API mocking, authentication, dynamic data, wait strategies, debugging, and anti-patterns. Use when writing, reviewing, or debugging Playwright tests.
user-invocable: false
---

# Playwright Test Automation Best Practices for EventHub (TypeScript)

## Overview

This skill defines the standards for writing, reviewing, and debugging Playwright end-to-end tests in the EventHub project using **TypeScript**.

All test-generation agents and code reviewers MUST follow these guidelines. Prefer type-safe, readable tests that verify user-visible behavior and remain stable as the application evolves.

This skill defines implementation standards. It does not replace feature requirements, business rules, or the project's actual Playwright configuration. When repository configuration conflicts with an example here, inspect the repository and follow the verified project configuration.

---

## 1. Project Test Setup

### Configuration reference

Use the repository's `playwright.config.ts` as the source of truth. The current project conventions are:

| Setting | Convention |
|---|---|
| Test directory | `./tests` |
| Base URL | `http://localhost:3000` |
| Test timeout | 30 seconds |
| Expect timeout | 5 seconds |
| Browser | Chromium (Desktop Chrome) |
| Parallel execution | Enabled (`fullyParallel: true`) |
| Reporter | HTML |
| Screenshot | Only on failure |
| Video | Retain on failure |

Do not silently change project-wide settings to make an individual test pass. If a setting needs to change, explain why and update the configuration deliberately.

### TypeScript configuration example

Use this as a reference only; preserve any additional settings already present in the project.

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    ...devices['Desktop Chrome'],
    browserName: 'chromium',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
});
```

If the project explicitly uses a single worker in CI, configure it intentionally:

```typescript
workers: process.env.CI ? 1 : undefined,
```

`undefined` lets Playwright choose its default worker count. Do not assume that `fullyParallel: false` means every test must run in one worker; these are separate settings.

### File naming and organization

- Test files: `tests/<feature-name>.spec.ts`
- Use descriptive kebab-case names: `booking-flow.spec.ts`, `cross-user-booking.spec.ts`.
- Group related tests using `test.describe()`.
- Page objects belong in `tests/pages/`.
- Shared fixtures and helpers should have clear, focused modules, for example `tests/fixtures/` and `tests/helpers/`.
- Avoid creating abstractions for one-off actions unless they materially improve clarity.

---

## 2. TypeScript Standards

### Type everything that benefits from an explicit contract

- Import Playwright types from `@playwright/test`.
- Type helper parameters such as `Page`, `Locator`, and `APIRequestContext`.
- Give reusable helper functions explicit parameter and return types when they clarify the contract.
- Prefer inferred types for straightforward local variables.
- Avoid `any`. Use `unknown` and narrow it when the data shape is not known.
- Define interfaces or type aliases for reusable mock data and domain objects.
- Do not use type assertions (`as SomeType`) to silence errors unless the runtime data has been validated.

Example:

```typescript
import type { Page } from '@playwright/test';

async function openLoginPage(page: Page): Promise<void> {
  await page.goto('/login');
}
```

### Prefer typed test data

```typescript
type EventStatus = 'draft' | 'published' | 'cancelled';

interface EventData {
  title: string;
  description: string;
  status: EventStatus;
  availableSeats: number;
}

const eventData: EventData = {
  title: `Test Event ${Date.now()}`,
  description: 'Event created by an automated test',
  status: 'published',
  availableSeats: 20,
};
```

Keep types aligned with the actual application/API contract. Do not invent fields or enum values; inspect the source types or API responses first.

### Avoid untyped JavaScript patterns

Do not convert a JavaScript example mechanically if it leaves implicit contracts unclear. Type Page Object constructor arguments and helper parameters, and type mock response structures where the API contract is known.

---

## 3. Locator Strategy (Priority Order)

Choose locators in this priority order, balancing stability and user-facing semantics:

### Priority 1: `data-testid`

```typescript
page.getByTestId('event-card');
page.getByTestId('book-now-btn');
```

Use for stable automation hooks when semantic locators are insufficient or ambiguous. Ask developers to add a meaningful `data-testid` when necessary. Test IDs should represent stable component intent, not styling or DOM position.

### Priority 2: Accessibility roles and accessible names

```typescript
page.getByRole('link', { name: 'Browse Events' });
page.getByRole('button', { name: 'Submit' });
page.getByRole('heading', { name: 'Upcoming Events' });
```

Prefer role locators when they express the same user interaction clearly and uniquely. Use the accessible name actually exposed by the application; do not guess punctuation or hidden text.

### Priority 3: Labels and placeholders

```typescript
page.getByLabel('Full Name');
page.getByLabel('Password');
page.getByPlaceholder('you@email.com');
page.getByPlaceholder('+91 98765 43210');
```

Prefer labels for form controls. Placeholders are secondary because they are often changed for UX or localization reasons.

### Priority 4: Stable element IDs

```typescript
page.locator('#login-btn');
page.locator('#event-title-input');
page.locator('#customer-email');
page.locator('#check-refund-btn');
```

Use explicit IDs when they are stable and meaningful. Prefer `getByTestId` or an appropriate semantic locator when available.

### Priority 5: CSS classes (last resort)

```typescript
page.locator('.confirm-booking-btn');
page.locator('.booking-ref');
```

Use only when no better locator exists. Styling classes, including utility classes, are implementation details and may change frequently.

### Never use

- XPath selectors for ordinary UI interactions.
- Long, brittle CSS chains such as `div > span:nth-child(2)`.
- Positional selectors (`first()`, `last()`, `nth()`) to conceal an ambiguous locator.
- Selectors based on generated or styling-only class names.
- A broad selector when a unique role, label, or test ID is available.

### Resolve strict-mode violations correctly

A locator used for a single-element action or assertion should identify exactly one element. If a locator matches multiple elements:

1. Inspect all matches and determine which element the test intends to use.
2. Prefer a more specific role/name, test ID, or scoped locator.
3. Scope the locator to the relevant card, dialog, or section when appropriate.
4. Do not add `.first()` or `.nth()` merely to make the error disappear.

Example: if an event title and a “Book Now” link share the same `href`, do not use the URL alone.

```typescript
// Preferred: identify the booking action by its test hook.
const bookNowButton = page.getByTestId('book-now-btn');
await expect(bookNowButton).toBeVisible();
await bookNowButton.click();

// Also good when the accessible name is unique.
const bookNowLink = page.getByRole('link', { name: 'Book Now' });
await expect(bookNowLink).toBeVisible();
```

---

## 4. Filtering and Scoping Patterns

### Filter cards by visible content

```typescript
import type { Locator, Page } from '@playwright/test';

function eventCard(page: Page, eventTitle: string): Locator {
  return page
    .getByTestId('event-card')
    .filter({ hasText: eventTitle });
}
```

If the title is expected to be unique, assert uniqueness instead of silently choosing the first match:

```typescript
const targetCard = eventCard(page, eventTitle);

await expect(targetCard).toHaveCount(1);
await targetCard.getByTestId('book-now-btn').click();
```

### Filter by a nested locator

```typescript
const matchingBooking = page.getByTestId('booking-card').filter({
  has: page.getByText(bookingReference, { exact: true }),
});

await expect(matchingBooking).toHaveCount(1);
```

The nested locator passed to `has` must be relative to the same card context and should represent the intended identifying content.

### Scope actions to a parent

```typescript
const targetCard = page
  .getByTestId('event-card')
  .filter({ hasText: eventTitle });

await expect(targetCard).toHaveCount(1);
await targetCard.getByTestId('book-now-btn').click();
```

Scoping reduces ambiguity and makes the test intent explicit.

---

## 5. Assertion Patterns

Import `expect` from `@playwright/test` and prefer web-first assertions. They retry until the condition is met or the assertion timeout expires.

### Visibility and state

```typescript
await expect(page.getByText('Event created!')).toBeVisible();
await expect(page.getByRole('alert')).toContainText('Booking confirmed');
await expect(page.getByTestId('error-banner')).toBeHidden();
```

Use `toBeHidden()` when the element may be absent or hidden. Use `not.toBeVisible()` when that distinction matches the intended assertion.

### URL assertions

```typescript
await expect(page).toHaveURL('http://localhost:3000/bookings');
await expect(page).toHaveURL(/\/events\/\d+$/);
```

Prefer relative navigation with a configured `baseURL`, but assert the resulting URL precisely enough to prove the expected navigation.

### Content assertions

```typescript
await expect(result).toContainText('Eligible for refund');
await expect(matchingCard).toContainText(eventTitle);
```

Use exact text matching when exact copy is part of the requirement. Otherwise, avoid brittle assertions against incidental wording.

### Values and counts

```typescript
await expect(page.getByTestId('event-card')).toHaveCount(6);
await expect(page.getByLabel('Email')).toHaveValue('tester@example.com');
```

For values already read into variables, use ordinary assertions:

```typescript
expect(seatsAfterBooking).toBe(seatsBeforeBooking - 1);
```

Do not use `expect(await locator.isVisible()).toBe(true)` when `await expect(locator).toBeVisible()` is available; the latter retries.

### Custom timeouts

```typescript
await expect(targetCard).toBeVisible({ timeout: 5_000 });
await expect(page.getByTestId('refund-spinner')).toBeHidden({
  timeout: 6_000,
});
```

Use custom timeouts only when a known operation justifies them. Do not routinely increase timeouts to hide slow or unreliable behavior.

---

## 6. Test Structure Patterns

### Standard test structure

```typescript
import { test, expect } from '@playwright/test';

const USER_EMAIL = process.env.E2E_USER_EMAIL;
const USER_PASSWORD = process.env.E2E_USER_PASSWORD;

test.describe('Booking flow', () => {
  test('allows an authenticated user to book an available event', async ({ page }) => {
    test.skip(
      !USER_EMAIL || !USER_PASSWORD,
      'Set E2E_USER_EMAIL and E2E_USER_PASSWORD to run this test',
    );

    // Step 1: Arrange — authenticate and navigate to the target event.
    await page.goto('/login');
    await page.getByLabel('Email').fill(USER_EMAIL!);
    await page.getByLabel('Password').fill(USER_PASSWORD!);
    await page.getByRole('button', { name: 'Log in' }).click();

    // Step 2: Act — perform the booking.
    await page.goto('/events');
    const targetCard = page
      .getByTestId('event-card')
      .filter({ hasText: 'Example Event' });

    await expect(targetCard).toHaveCount(1);
    await targetCard.getByTestId('book-now-btn').click();

    // Step 3: Assert — verify the user-visible outcome.
    await expect(page.getByRole('alert')).toContainText('Booking confirmed');
  });
});
```

The labels, routes, button names, and success message above are illustrative. Verify the actual EventHub UI before using them. Prefer fixtures or authenticated storage state when the project already provides them.

Avoid non-null assertions on credentials in production test helpers. The example uses them only after an explicit skip guard; a typed helper that validates environment variables is preferable for shared use.

### Arrange–Act–Assert

Structure each test around three clear phases:

1. **Arrange:** establish the required user, data, and application state.
2. **Act:** perform the user interaction being tested.
3. **Assert:** verify the observable outcome and relevant side effects.

For multi-step flows, use concise comments to separate meaningful steps:

```typescript
test('creates an event, books it, and verifies the remaining seats', async ({ page }) => {
  // -- Step 1: Authenticate --
  // -- Step 2: Create the event --
  // -- Step 3: Book the event --
  // -- Step 4: Verify the remaining seats --
});
```

Do not add comments that merely repeat the code. Each test should prove a clear behavior and should not depend on another test having run first.

---

## 7. Page Object Model (POM)

Use the Page Object Model when repeated page interactions or a larger suite justify the abstraction. Do not create a page class for every small component by default.

### TypeScript page object example

```typescript
// tests/pages/LoginPage.ts
import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password');
    this.loginButton = page.getByRole('button', { name: 'Log in' });
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
```

Usage in a test:

```typescript
import { test, expect } from '@playwright/test';
import { LoginPage } from './pages/LoginPage';

test('user can log in', async ({ page }) => {
  const loginPage = new LoginPage(page);

  await loginPage.goto();
  await loginPage.login('tester@example.com', 'provided-by-test-secret-store');

  await expect(page).toHaveURL(/\/(events|dashboard)$/);
});
```

The credentials and expected destination above are placeholders. Use the project's actual authentication contract and test environment.

### POM rules

- One page class per page or substantial page-level workflow.
- Type the `Page` and `Locator` properties.
- Store stable locators as `readonly` properties where useful.
- Methods should represent meaningful user actions, not every low-level click or fill.
- Keep test-specific assertions in test files; page objects should primarily encapsulate page interactions.
- Do not hide important outcomes inside generic helper methods.
- Page objects live in `tests/pages/`.
- Avoid exposing implementation details that tests do not need.

---

## 8. API Mocking (Route Interception)

### When to mock

Use route interception when the test is specifically about frontend behavior under a controlled response, for example:

- Empty, full, or paginated event lists.
- Conditional banners or feature-flag states.
- Error and loading states.
- A deterministic response that would otherwise be difficult to produce.

Do not mock the API in a test whose purpose is to verify the real end-to-end integration between the UI and backend.

### Typed route example

```typescript
import type { Page } from '@playwright/test';

interface EventSummary {
  id: number;
  title: string;
  availableSeats: number;
}

interface EventsResponse {
  data: EventSummary[];
  pagination: {
    page: number;
    totalPages: number;
    total: number;
    limit: number;
  };
}

const sixEventsResponse: EventsResponse = {
  data: [],
  pagination: {
    page: 1,
    totalPages: 1,
    total: 6,
    limit: 12,
  },
};

async function mockEventsApi(
  page: Page,
  response: EventsResponse,
): Promise<void> {
  await page.route('**/api/events**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response),
    });
  });
}
```

The interface and payload must match the actual EventHub API contract. The sample deliberately does not fabricate six event records.

### Mocking guidance

- Register routes before navigating to the page or triggering the request.
- Match the intended endpoint and HTTP method where possible.
- Keep mock data deterministic and local to the test or a dedicated fixture.
- Include only fields required by the actual API schema.
- Assert the UI behavior caused by the mocked response.
- Do not use mocks to conceal a broken backend integration.

---

## 9. Authentication and Test Users

### Credential handling

Never commit real passwords, tokens, API keys, or session cookies into test files or this skill document.

Use environment variables or the project's approved secret store:

```typescript
const userEmail = process.env.E2E_USER_EMAIL;
const userPassword = process.env.E2E_USER_PASSWORD;

if (!userEmail || !userPassword) {
  throw new Error(
    'Missing E2E_USER_EMAIL or E2E_USER_PASSWORD environment variables',
  );
}
```

For optional test suites, a `test.skip()` guard may be appropriate. For required CI suites, fail fast when required secrets are missing.

### Test-user roles

The EventHub reference setup describes these test identities:

| User | Email | Purpose |
|---|---|---|
| Gmail User | `rahulshetty1@gmail.com` | Primary tester |
| Yahoo User | `rahulshetty1@yahoo.com` | Cross-user tests |

The reference material includes a shared password, but this skill intentionally does not reproduce it. Obtain credentials from the project's approved secret store or environment configuration.

### Authentication best practices

- Use a dedicated test account for each role or permission level.
- Keep cross-user tests explicit about which account performs each action.
- Avoid relying on a shared mutable account when tests may run concurrently.
- Use Playwright `storageState` only when the project has a safe, repeatable way to create and refresh it.
- Do not commit authenticated storage-state files containing live session credentials.
- Verify authentication by checking an observable authenticated state, not merely by assuming the login click succeeded.

---

## 10. Dynamic Test Data and Isolation

### Generate unique data

Avoid hardcoded database IDs and names that may collide across runs.

```typescript
const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const eventTitle = `E2E Event ${uniqueSuffix}`;
```

For deterministic tests, prefer a project-supported seeded-data or fixture strategy over random data. If randomness is used, log the generated identifier so failures can be diagnosed.

### Isolation rules

- Each test must establish the state it needs.
- Do not depend on test execution order.
- Clean up created data when the application supports safe cleanup.
- Avoid sharing mutable data between tests.
- Make tests safe to retry.
- Use separate users or isolated records for cross-user and concurrency scenarios.
- Do not hardcode event IDs, booking IDs, or database-generated references unless the test explicitly targets a seeded fixture whose stability is guaranteed.

---

## 11. Wait Strategies

### Prefer Playwright auto-waiting

```typescript
await expect(page.getByText('Event created!')).toBeVisible();
await expect(page.getByTestId('loading-spinner')).toBeHidden();
```

Playwright actions and web-first assertions wait for relevant conditions automatically. Prefer these over manually waiting for time.

### Navigation and page readiness

```typescript
await page.goto('/events', { waitUntil: 'domcontentloaded' });
await expect(page.getByRole('heading', { name: 'Events' })).toBeVisible();
```

Choose a readiness condition that matches the application. `networkidle` can be unreliable for applications with polling, streaming, analytics, or persistent network connections. Do not use it as a default substitute for a meaningful UI assertion.

### Never use arbitrary sleeps

```typescript
// BAD — timing-dependent and flaky.
await page.waitForTimeout(2_000);
```

### Exception: testing timed UI behavior

A fixed wait may be justified only when elapsed time itself is the behavior under test. Even then, prefer observing the actual state transition:

```typescript
const spinner = page.getByTestId('refund-spinner');

await expect(spinner).toBeVisible();
await expect(spinner).toBeHidden({ timeout: 6_000 });
```

Do not add sleeps to make a flaky test appear stable.

---

## 12. Debugging and Running Tests

### Run the full suite

```bash
npx playwright test
```

### Run one test file

```bash
npx playwright test tests/booking-flow.spec.ts --reporter=line
```

### Run a named test

```bash
npx playwright test -g "allows an authenticated user to book"
```

### Run with UI mode

```bash
npx playwright test --ui
```

### View the HTML report

```bash
npx playwright show-report
```

### Debugging practices

- Re-run the smallest failing test first.
- Inspect the full error, call log, trace, screenshot, and video when available.
- Confirm whether the failure is caused by the test, application behavior, environment, or test data.
- Check locator match counts when strict mode fails.
- Prefer Playwright Inspector and trace viewer over adding sleeps or random retries.
- Add concise diagnostic logs for generated event names, booking references, and before/after values when useful.
- Remove temporary debugging code before committing.

Example:

```typescript
console.info(`Created event: "${eventTitle}"`);
console.info(`Booking confirmed. Reference: ${bookingReference}`);
console.info(`Seats before: ${seatsBefore}; after: ${seatsAfter}`);
```

Do not log passwords, access tokens, cookies, or other secrets.

---

## 13. Anti-Patterns to Avoid

| Anti-pattern | Why it is problematic | Do instead |
|---|---|---|
| `page.waitForTimeout(N)` | Timing-dependent and flaky | Use web-first assertions |
| `div > span:nth-child(2)` | Fragile DOM structure | Use role, label, test ID, or scoped locator |
| Ambiguous locator plus `.first()` | Hides strict-mode problems | Identify and scope the intended element |
| Hardcoded generated IDs | Breaks when database state changes | Create or seed deterministic data |
| `test.only()` committed | Silently excludes other tests | Remove before commit |
| No assertion after an action | Test may pass without proving behavior | Assert the expected outcome |
| Shared mutable state | Causes order-dependent failures | Isolate each test |
| Hardcoded credentials | Exposes secrets | Use environment variables or secret storage |
| Excessive POM abstraction | Makes test intent hard to follow | Abstract repeated meaningful workflows |
| Mocking every API | Does not verify real integration | Mock only for controlled UI-state tests |
| Increasing timeouts blindly | Masks performance or synchronization issues | Identify the actual readiness condition |
| CSS utility-class selectors | Couples tests to styling | Use semantic locators or test IDs |
| `any` throughout test code | Removes useful type checking | Define interfaces and narrow `unknown` |
| Catching and ignoring errors | Can make failures look successful | Let unexpected errors fail the test |

---

## 14. Review Checklist

Before considering a test complete, verify:

- [ ] The file uses the `.spec.ts` extension.
- [ ] The test is written in TypeScript and imports from `@playwright/test`.
- [ ] The test name describes the behavior being validated.
- [ ] The test is independent and establishes its own preconditions.
- [ ] Locators follow the priority strategy and resolve uniquely.
- [ ] No locator ambiguity is hidden with positional selection.
- [ ] Assertions verify user-visible outcomes and important side effects.
- [ ] Web-first assertions are used instead of manual polling or sleeps.
- [ ] Test data is unique or comes from a documented deterministic fixture.
- [ ] Credentials and tokens are not hardcoded or logged.
- [ ] API mocking is used only when appropriate and matches the real contract.
- [ ] Page objects are used only where they improve maintainability.
- [ ] No `test.only()`, temporary debugging code, or ignored errors remain.
- [ ] The relevant test has been run and the result is reported accurately.

---

## 15. Primary Goal

Write TypeScript Playwright tests that are reliable, readable, maintainable, isolated, and focused on real user behavior.

Prefer the simplest locator and test structure that clearly expresses the intended behavior. When a test fails, diagnose the cause using evidence rather than weakening assertions, adding arbitrary waits, or hiding ambiguity.
