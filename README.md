# Playwright + TypeScript POM Framework

## Framework Overview

This is a small, beginner-friendly test automation framework built with **Playwright Test** and **TypeScript**.
It tests **EventHub**, an event-booking practice app at
[https://eventhub.rahulshettyacademy.com/](https://eventhub.rahulshettyacademy.com/).

It shows these ideas:

- **Page Object Model (POM):** locators and page actions live in page classes, not in tests.
- **Custom fixtures:** tests receive ready-made page objects such as `loginPage`.
- **External test data:** reusable values, such as login credentials, come from a JSON file.
- **Environment config:** the base URL comes from `.env`.
- **Reporting:** an HTML report, plus screenshots, video and traces when a test fails.
- **Cross-browser ready:** a Chromium project is active; Firefox and WebKit projects are in the config but commented out.

Current tests:

- `tests/Login.spec.ts`: log in with valid credentials; log in with invalid credentials (stays on `/login` and shows an error).
- `tests/Home.spec.ts`: log in and land on the home page; log in and open the "Dilli Diwali Mela" event.

## Project Structure

```text
playwright-framework/
├── pages/
│   ├── BasePage.ts          # Generic actions any page can use (click, fill, hover, ...)
│   ├── LoginPage.ts         # Locators and actions for the EventHub sign-in page
│   └── HomePage.ts          # Locators and actions for the home page after login
├── fixtures/
│   └── baseFixture.ts       # Extends Playwright's `test` to provide `loginPage` and `homePage`
├── utils/
│   └── TestDataReader.ts    # Reads test-data/testData.json with typing
├── tests/
│   ├── Login.spec.ts        # EventHub login tests (valid and invalid credentials)
│   └── Home.spec.ts         # Home page tests after login
├── test-data/
│   └── testData.json        # Reusable test data (valid and invalid login credentials)
├── docs/
│   └── test-scenarios.md    # Functional test scenarios (written by the /create-scenarios skill)
├── .claude/skills/          # Claude Code skills for the scenario → strategy → test workflow
├── playwright.config.ts     # Browsers, baseURL, retries, reporters, screenshots/video/trace
├── tsconfig.json            # Strict TypeScript settings
├── package.json             # Dependencies and npm scripts
├── .env                     # BASE_URL
├── .gitignore
└── README.md
```

| Path | What it is for |
| --- | --- |
| `pages/` | Page objects. Each class wraps one page of the application. |
| `fixtures/` | Custom Playwright fixtures that create page objects for tests. |
| `utils/` | Small helpers. Here, only the test data reader. |
| `tests/` | Test specs. They contain scenarios, steps and assertions only. |
| `test-data/` | JSON data that tests share, so values are not hard-coded in tests. |

## Installation

Requires Node.js 18 or later.

```bash
npm install
npx playwright install
```

`.env` is in `.gitignore`. After a fresh clone, create `.env` in the project root:

```text
BASE_URL=https://eventhub.rahulshettyacademy.com
```

If `.env` is missing, the config falls back to the same URL.

## Running Tests

```bash
npm test                 # all tests, Chromium, with a visible browser window
npm run test:headed      # same as npm test (the config already sets headless: false)
npm run test:debug       # opens the Playwright Inspector to step through tests
npm run test:chromium    # Chromium only
npm run test:firefox     # Firefox only (uncomment the firefox project in playwright.config.ts first)
npm run test:webkit      # WebKit only (uncomment the webkit project in playwright.config.ts first)
npm run typecheck        # TypeScript compile check
```

To run without a visible browser, set `headless: true` in `playwright.config.ts`.

Locally a failing test is retried once (twice on CI).

Run a single test by its title, or by file and line:

```bash
npx playwright test -g "with invalid credentials"
npx playwright test tests/Login.spec.ts:19
```

Some titles appear in more than one spec file, so a broad `-g` filter can match several tests.

## HTML Report

Every run writes an HTML report to `playwright-report/`. To open it:

```bash
npm run report
```

For a failed test the report includes the screenshot, the video and, if the test was retried, a trace.
Open the trace to step through every action with the DOM snapshot, network and console.

## Adding New Tests

1. Add a `test(...)` to `tests/Login.spec.ts`, or create a new `tests/<Feature>.spec.ts` file.
2. Import `test` and `expect` from `../fixtures/baseFixture` and use page objects from the fixture.
3. Put assertions in the test with `expect`.
4. Put any reusable values in `test-data/testData.json` and add their types to the `TestData` interface in `utils/TestDataReader.ts`.

```typescript
import { test, expect } from '../fixtures/baseFixture';

test('Verify login with a wrong password stays on the login page', async ({ loginPage, page }) => {
    await loginPage.navigate();

    await loginPage.login('student@example.com', 'wrong-password');

    await expect(page).toHaveURL(/\/login/);
});
```

If a page action is missing, add it to the page object first (see the next section). Then call it from the test.

## Adding New Page Methods

**`BasePage.ts`:** add a method here only if it is **generic**. It takes a `Locator` and works on any page.
Examples: `click`, `fill`, `hover`, `waitForElement`. It must not contain locators for a specific page, and it must not contain assertions.

**A specific page object (`LoginPage.ts`, ...):** add a method here if it belongs to **one page**: a new locator, or a
user action such as "log in". Build these on the `BasePage` methods.

**Tests:** keep all `expect` assertions in the spec file, never in a page object.
Page methods either perform an action or return a value or `Locator` for the test to check.

For a new page of the application, create `pages/NewPage.ts` that extends `BasePage`, then add it to the fixture
type in `fixtures/baseFixture.ts`:

```typescript
type PageFixtures = {
    loginPage: LoginPage;
    homePage: HomePage;
    newPage: NewPage;
};

export const test = base.extend<PageFixtures>({
    loginPage: async ({ page }, use) => { await use(new LoginPage(page)); },
    homePage: async ({ page }, use) => { await use(new HomePage(page)); },
    newPage: async ({ page }, use) => { await use(new NewPage(page)); },
});
```

## Notes

- After a successful login EventHub goes to `/` and shows the user's email and a **Logout** button in the top navigation. The login tests check for both.
- A failed login keeps the user on `/login` and shows the message "Invalid email or password".
- Tests run against the live hosted app, so a failure can come from the site or its data, not only from the test code.

## Test Design Workflow (Claude Code skills)

The `.claude/skills/` folder holds three Claude Code skills that you run in order by typing the slash command:

1. `/create-scenarios [feature]` writes functional test scenarios to `docs/test-scenarios.md`.
2. `/test-strategy [feature]` assigns each scenario a test layer (Unit, API, Component or E2E) and writes `docs/test-strategy.md`.
3. `/generate-tests [feature]` writes the Playwright spec and runs it against the live app until it passes. It needs a Playwright MCP server in your Claude Code setup.

`playwright-best-practices` is a coding-standards reference that the other skills read; you don't run it directly.
