# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

A small Playwright + TypeScript Page Object Model framework that tests **EventHub**
(https://eventhub.rahulshettyacademy.com/), a hosted third-party event-booking practice app. The app's
frontend/backend source is not part of this repo — all knowledge about its behavior comes from the live
site and the OpenAPI docs it links to, not from reading application source.

Not a git repository.

## Commands

```bash
npm install
npx playwright install        # install browser binaries (first time only)

npm test                      # run all tests (browser is visible: config sets headless: false)
npm run test:headed           # same as npm test, given the config (to run headless, change `headless`)
npm run test:debug            # Playwright Inspector, step through a test
npm run test:chromium         # single-browser runs
npm run test:firefox
npm run test:webkit
npm run typecheck             # tsc --noEmit
npm run report                # open the last HTML report
```

Run a single test by title or by file:line (works with any of the above npm scripts, or directly):

```bash
npx playwright test -g "with invalid credentials"
npx playwright test tests/Login.spec.ts:19
```

Titles are not unique: "Verify user can log in to EventHub with valid credentials" exists in both
`Login.spec.ts` and `Home.spec.ts`, so a `-g "log in to EventHub"` filter matches several tests.

Config details that affect runs: `retries` is 1 locally (2 on CI), so a failing test runs twice and its trace
is captured on that retry (`trace: 'on-first-retry'`); test timeout 60s, expect 10s, action 15s, navigation 30s.
Tests hit the live hosted app, so failures can come from the site or its data, not only from the code.

Only the `chromium` project is actually active in `playwright.config.ts` — `firefox` and `webkit` are
commented out, so `npm run test:firefox` / `test:webkit` will no-op until those project entries are
uncommented.

`.env` holds `BASE_URL` and is listed in `.gitignore`. If missing, config falls back to
`https://eventhub.rahulshettyacademy.com`.
## Architecture

**Page Object Model**, strictly layered:

- `pages/BasePage.ts` — generic, app-agnostic actions only (`click`, `fill`, `type`, `hover`, `check`,
  `waitForElement`, ...). Takes a `Locator` as a parameter; never holds a locator or assertion of its own.
- `pages/<Feature>Page.ts` (e.g. `LoginPage.ts`, `HomePage.ts`) — extends `BasePage`. Holds that page's
  locators and user actions (e.g. `login(email, password)`). Builds on `BasePage` methods; still no
  assertions here — page methods perform an action or return a `Locator`/value for the test to check.
- `fixtures/baseFixture.ts` — extends Playwright's `test` via `base.extend<PageFixtures>()` to inject
  ready-made page objects (`loginPage`, `homePage`) into tests. All specs import `test`/`expect` from here,
  never from `@playwright/test` directly.
- `tests/*.spec.ts` — scenarios, steps, and `expect` assertions only.
- `utils/TestDataReader.ts` — typed, cached reader over `test-data/testData.json`. The `TestData` interface
  here is the single source of truth for the JSON shape; update it whenever `testData.json` gains new keys.

To add a new page: create `pages/NewPage.ts extends BasePage`, then register it in the `PageFixtures` type
and `test.extend(...)` block in `fixtures/baseFixture.ts`.

## Subagents (`.claude/agents/`)

- `pr-reviewer` — read-only reviewer. Diffs the current branch (or a named branch) against `origin/main`,
  checks it against the POM layering rules above and the `playwright-best-practices` checklist, runs
  `npm run typecheck`, and reports findings as Blocking / Should fix / Nits with a merge verdict. Ask for it
  in chat ("use the pr-reviewer agent to review my branch"). It does not run the Playwright suite unless asked.

## Agent skills (`.claude/skills/`)

Each skill lives in its own `.claude/skills/<name>/SKILL.md` (standard Claude Code skill layout). This repo
defines a three-stage custom workflow, each stage writing a doc consumed by the next:

1. `/create-scenarios [feature]` — produces `docs/test-scenarios.md` (functional scenarios using a mandatory
   six-lens framework: Happy Path, Business Rules, Security, Negative, Edge Cases, UI State).
2. `/test-strategy [feature]` — reads `docs/test-scenarios.md`, assigns each scenario a test-pyramid layer
   (Unit/API/Component/E2E), writes `docs/test-strategy.md`.
3. `/generate-tests [feature]` — reads the strategy doc and the `playwright-best-practices` skill, writes the
   actual `tests/*.spec.ts` file, then validates it with a real browser via Playwright MCP and iterates
   (write → run → debug → fix) until the test passes for real. Do not consider a generated test done just
   because it compiles — it must pass against the live app.

`playwright-best-practices` (`user-invocable: false`) is a standards reference pulled in by the other
skills, not run directly. Its own code samples are illustrative/generic (e.g. `baseURL: 'http://localhost:3000'`,
page objects under `tests/pages/`, test users `rahulshetty1@gmail.com`/`rahulshetty1@yahoo.com`) and do
**not** match this repo's real conventions — follow the actual `playwright.config.ts`, the top-level
`pages/`/`fixtures/` layout, and `test-data/testData.json` instead, per the skill's own stated rule that
repo configuration wins over its examples.

Notes on the three workflow skills as currently written:
- All three set `disable-model-invocation: true`: only the user can start them by typing the slash command.
- They reference an `eventhub-domain` skill and `frontend/`/`backend/` source directories, neither of which
  exists (EventHub is an external hosted app). In `test-strategy` and `generate-tests` those references are
  already commented out; `create-scenarios` still lists them as active sources. Fall back to the live site,
  the OpenAPI spec (embedded at `https://api.eventhub.rahulshettyacademy.com/api/docs`), and the existing
  `tests/`/`pages/` as the real sources of truth.
- `docs/test-scenarios.md` and `docs/test-strategy.md` exist (login and session/route-guard scope). The strategy redefines the
  layers for a black-box app: "Component" = one page with the backend mocked via `page.route`; "Unit" = only
  helpers this repo owns; API tests target `https://api.eventhub.rahulshett relies on a Playwright MCP server. The project-level `.mcp.json` defines one
  (`playwright`, launched via `cmd /c npx @playwright/mcp@latest`, so that entry is Windows-specific).
- Scenario IDs (`TC-xxx`) from `docs/test-scenarios.md` are carried into generated test titles
  (e.g. `TC-200: ...` in `tests/Session.spec.ts`), which makes `-g "TC-200"` a unique filter. The older
  hand-written tests in `Login.spec.ts`/`Home.spec.ts` have no IDs.
- `.claude/test-strategy/skill.md` is a stale duplicate outside the skills layout (it says `tests/*.spec.js`);
  Claude Code does not load it. Edit `.claude/skills/test-strategy/SKILL.md` instead.
