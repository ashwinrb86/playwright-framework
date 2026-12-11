# Test Strategy: Login and Session

- **Input:** `docs/test-scenarios.md` (42 scenarios, TC-001 to TC-506, login scope, dated 2026-12-08)
- **Date:** 2026-12-09
- **Consumed by:** `/generate-tests`

## 1. Sources and Constraints

| Source | Used for |
|---|---|
| `docs/test-scenarios.md` | Every scenario, rule (BR-xx, UI-xx) and finding (F-xx, C-xx, Q-xx) cited below |
| OpenAPI spec, `https://api.eventhub.rahulshettyacademy.com/api/docs/` (`swagger-ui-init.js`) | Endpoint list and API base URL. **Server:** `https://api.eventhub.rahulshettyacademy.com/api`. **Paths:** `/auth/login`, `/auth/register`, `/auth/me`, `/bookings`, `/bookings/{id}`, `/bookings/ref/{ref}`, `/events`, `/events/{id}`, `/config`, `/health`. Only `GET /auth/me` declares `security: bearerAuth`. |
| Live probe, 2026-12-09 | `GET /api/bookings` with no token returned `401 {"success":false,"error":"Unauthorized"}`. `GET /api/health` returned `200`. |
| `playwright-best-practices` skill | Mocking rules (section 8), auth and test users (section 9), isolation (section 10) |
| `tests/Login.spec.ts`, `tests/Home.spec.ts`, `pages/*.ts`, `fixtures/baseFixture.ts` | Existing coverage and anti-patterns (section 6) |

**EventHub is a hosted third-party app, so this repo has no frontend or backend source.** That changes what each layer means here:

| Layer | Meaning in this repo | Tooling |
|---|---|---|
| **Unit** | Pure TypeScript helpers that this repo owns, such as a JWT payload decoder. EventHub's own logic cannot be unit-tested from here. | Playwright test runner with no `page` fixture, so no browser starts |
| **API** | HTTP contract tests against the real API | Playwright `request` fixture, `baseURL` = API server above |
| **Component** | One page (`/login`) loaded in a real browser with the backend **mocked** via `page.route`. This is the black-box stand-in for component tests, because no components can be mounted. | `page` plus `page.route('**/api/auth/login', ...)` |
| **E2E** | Real UI plus real backend, across pages or session state | Existing page objects and fixtures |

As a result **API is the widest layer, not Unit.** That is the correct pyramid shape for black-box testing a hosted app. The rule to keep the top narrow still applies.

## 2. Distribution

| Layer | Primary count | Share | Focus | Est. time per test | Est. total |
|---|---|---|---|---|---|
| Unit | 0 (+1 helper test, see TC-104) | — | JWT decode helper that TC-104 relies on | < 50 ms | < 0.1 s |
| API | 18 | 43 % | Auth contract, validation (BR-01 to BR-04), token rules, protected-route access | 0.3–1 s | ~15 s |
| Component | 15 | 36 % | Login form states, client-side feedback, error and loading states, request shape | 2–4 s | ~45 s |
| E2E | 9 | 21 % | Real login, route guards, logout, session persistence | 5–10 s | ~70 s |
| **Total** | **42** | | | | **~2.5 min** serial; less with `fullyParallel` |

Times are estimates for the live site with one Chromium worker; they do not count the retry that `retries: 1` adds to a failing test.

**Shift from the scenario doc's suggested layers:** E2E 22 → 9, API 12 → 18, Component 7 → 15. Thirteen scenarios moved down, and none moved up.

## 3. Layer Assignments

Legend: **Moved** = layer changed from the scenario doc. **Blocked** = cannot be automated yet. **Q-xx** = assertion depends on an open question, so assert only what is observed and mark the rest `test.fixme` or leave it as a recorded observation.

### 3.1 API (18)

Proposed file: `tests/api/auth.api.spec.ts` (bookings cases: `tests/api/bookings.api.spec.ts`).

| ID | Pri | Scenario | Endpoint | Key assertions | Notes |
|---|---|---|---|---|---|
| TC-003 | P0 | Login returns token and identity | `POST /auth/login` | 200, `success: true`, non-empty `token`, `user.email`, numeric `user.id` | Contract half of TC-001 |
| TC-004 | P1 | Token accepted by `/auth/me` | `GET /auth/me` | 200, email = test user | Token from TC-003 setup |
| TC-101 | P1 | Missing fields rejected | `POST /auth/login` | `{}`, email-only, password-only → 400, `success: false`, no `token` | Error body shape: assert `success` and absence of `token` only |
| TC-103 | P2 | Password < 6 chars rejected | `POST /auth/login` | 5-char password → 400, no token | Boundary pair with TC-400 |
| TC-104 | P2 | Token lifetime is 7 days | `POST /auth/login` | Decoded `exp − iat` = 604 800 | **Moved** from Unit; see 4.3 |
| TC-202 | P1 | `/auth/me` without token | `GET /auth/me` | 401, `error: "Unauthorized"` | |
| TC-203 | P1 | Tampered token | `GET /auth/me` | 401, no identity | Flip one signature character |
| TC-208 | P1 | Bookings without token | `GET /bookings` | 401, no records | Unblocked: live probe confirms 401 (see 5) |
| TC-209 | P1 | Cross-account bookings | `GET /bookings`, `/bookings/{id}`, `/bookings/ref/{ref}` | A cannot see B's bookings | **Blocked**: needs a second account |
| TC-302 | P1 | Wrong password → 400 | `POST /auth/login` | 400, `error: "Invalid credentials"`, no token | Authoritative check for TC-300 |
| TC-303 | P2 | Unknown email → 404 | `POST /auth/login` | 404, `error: "User not found"` | Pins down finding F-01 (enumeration) |
| TC-304 | P2 | Password case-sensitive | `POST /auth/login` | `SECRET123` → 400 | **Moved** from E2E (server rule) |
| TC-305 | P2 | Injection-style input | `POST /auth/login` | `' OR '1'='1` → 400 or 404, no token, body has no stack trace or SQL text | **Moved** from E2E |
| TC-400 | P3 | 6-char password passes length check | `POST /auth/login` | 400 with `"Invalid credentials"`, not a validation error | |
| TC-401 | P2 | Whitespace-only fields | `POST /auth/login` | `"   "` / `"   "` → 400, no token | **Moved** from E2E. UI half folded into TC-100 |
| TC-402 | P3 | Email with surrounding spaces | `POST /auth/login` | Record status; no assertion on outcome | **Moved** from E2E; Q-02 |
| TC-403 | P3 | Uppercase email | `POST /auth/login` | Record status | **Moved** from E2E; Q-02 |
| TC-405 | P2 | Expired token | `GET /auth/me` | 401 | **Blocked**: no way to get a genuinely expired token (a re-signed one is TC-203) |

**Defense-in-depth API additions** (no new scenario IDs; implement as extra cases in the same spec):
- **TC-102-API:** BR-03 email format at the API. Send `studentexample.com` → expect 400, no token. The scenario doc only checks BR-03 through the UI.

### 3.2 Component — `/login` with mocked backend (15)

Proposed file: `tests/component/login.ui.spec.ts`. Mock `POST **/api/auth/login` with `page.route`, registered before `loginPage.navigate()`. Mocked bodies must follow `AuthResponse` / error shapes from the OpenAPI spec.

| ID | Pri | Scenario | Mock | Key assertions | Notes |
|---|---|---|---|---|---|
| TC-002 | P2 | Enter submits the form | Observe only (`page.waitForRequest`) | Pressing Enter in Password sends `POST /auth/login` with the entered email and password | **Moved** from E2E; see 4.1 |
| TC-005 | P3 | Register link | None | Click goes to `/register` in the same tab | **Moved** from E2E; no backend involved |
| TC-100 | P1 | Required fields on the form | Spy on `/auth/login` | All three variants, plus whitespace-only (TC-401 UI half): user stays on `/login`, not logged in | **Moved** from E2E. Message text: Q-01 |
| TC-102 | P2 | Email format feedback | Spy on `/auth/login` | Stays on `/login`; record whether a request is sent | **Moved** from E2E. Message text: Q-01 |
| TC-204 | P1 | UI does not reveal registered emails | 400 `"Invalid credentials"`, then 404 `"User not found"` | Same notification text and position for both | **Moved** from E2E; see 4.2 |
| TC-205 | P1 | Password masked | None | Password input has `type="password"` | |
| TC-206 | P2 | No credentials in URL | 400 | URL stays `/login` with no query string; captured request is `POST` with a JSON body | **Moved** from E2E |
| TC-307 | P2 | API unavailable | `route.abort()`, then 500 | Stays on `/login`, error shown, no hang, retry possible | Q: expected text unknown |
| TC-404 | P3 | Repeated Sign In clicks | 200 after a 2 s delay | Count login requests; record whether more than one is sent | **Moved** from E2E. Route delay replaces network throttling |
| TC-500 | P2 | Initial form state | None | Heading, subtitle, labels, placeholder `you@email.com`, empty fields, button enabled | |
| TC-501 | P2 | Error notification shown | 400 | Notification text "Invalid email or password" and a Dismiss button | **Moved** from E2E; the real-backend message is covered by TC-301 |
| TC-502 | P3 | Notification can be dismissed | 400 | Dismiss closes it; form still usable | Auto-dismiss timing: Q-05 |
| TC-503 | P3 | Fields after failed login | 400 | Both fields keep their values | Current behaviour; Q-04 |
| TC-505 | P3 | Loading state | 200 after a delay | Record button state while the request is pending | Q: no documented loading state |
| TC-506 | P3 | External links open in a new tab | None | `context.waitForEvent('page')`; new tab URL; original tab still on `/login` | |

### 3.3 E2E — real UI and real backend (9)

Proposed files: keep `tests/Login.spec.ts` for login flows; add `tests/Session.spec.ts` for guards, logout and refresh.

| ID | Pri | Scenario | Why it must be E2E | Notes |
|---|---|---|---|---|
| TC-001 | P0 | Successful login | Critical journey: real token, real redirect, logged-in navigation | **Exists** in `Login.spec.ts`; remove the duplicate in `Home.spec.ts` |
| TC-200 | P0 | Logged-out user opening `/` goes to `/login` | Route guard across two pages; protects all content | Parameterise with TC-201 |
| TC-201 | P1 | Logged-out user opening `/bookings` goes to `/login` | Same guard on a data page | Not yet observed (Clarification required) |
| TC-207 | P1 | Logout ends the UI session | Multi-page session flow (logout → `/bookings` → Back) | Server-side token revocation is untestable (F-03) |
| TC-300 | P0 | Registered email, wrong password | Only real check that a 400 never logs the user in through the UI; also assert the message equals TC-301's | See 4.4 |
| TC-301 | P1 | Unregistered email | Real 404 → UI message mapping | **Exists** in `Login.spec.ts` |
| TC-306 | P2 | Login after a failed attempt | Real fail-then-succeed sequence; no lockout | Could not be mocked without faking the home page's API calls |
| TC-406 | P3 | Logged-in user opens `/login` | Needs a real session | Record behaviour; Q-03 |
| TC-504 | P2 | Session persists after refresh | Real token storage | Storage mechanism unknown |

### 3.4 Unit (helper only)

| ID | Target | Assertion |
|---|---|---|
| TC-104-U | New `utils/jwt.ts` with `decodeJwtPayload(token): { iat: number; exp: number; ... }` | Decodes a fixed sample JWT correctly; throws on a malformed token. TC-104 (API) uses this helper. |

## 4. Rationale for Contested Assignments

### 4.1 TC-002 (Enter submits): E2E → Component
The behaviour under test is "Enter triggers submit". It is satisfied as soon as `POST /auth/login` fires with the right body. What happens after a successful login is already TC-001's job. Repeating the full login only adds runtime and flakiness from the live site.

### 4.2 TC-204 (no account enumeration in the UI): E2E → Component
The claim is about the **frontend's mapping** of two different API responses (400 and 404, BR-06 and BR-07) to one message. Mocking both responses tests that mapping deterministically and does not depend on account state. The real-backend message is still checked twice at E2E (TC-300, TC-301), so the security property has coverage at both layers. The API-level enumeration (F-01) is pinned by TC-303. **That test documents the risk; it does not fix it.**

### 4.3 TC-104 (7-day expiry): Unit → API, plus a Unit helper
`exp − iat` is a property of a token **the server issues**, so it is an API contract check. The only pure logic is base64url-decoding the payload, which belongs in a small repo-owned helper with its own unit test. The scenario doc's "Unit" label would only fit if this repo held the backend's token-signing code.

### 4.4 TC-300 (wrong password): kept at E2E despite TC-302
Push-down rule 5 suggests API alone (TC-302). It stays at E2E because it is **P0** and is the only test proving that the UI handles a *real* 400 without logging the user in. TC-301 exercises the 404 path, and the UI could treat the two differently, which is exactly the F-01 concern. Both are cheap single-page tests. This is deliberate defense-in-depth, not duplication.

### 4.5 TC-100 / TC-102 / TC-401 (validation): E2E → API + Component
These are "input validation at E2E", which the strategy flags as an anti-pattern. The server rule is enforced in TC-101, TC-102-API, TC-103 and TC-401 (API). The UI feedback is checked with the backend spied or mocked. Because the form sets `novalidate` and the app's own messages are unknown (Q-01), the component tests assert only "not logged in, stays on `/login`, and whether a request was sent" until Q-01 is answered.

### 4.6 TC-304, TC-305, TC-402, TC-403 (credential matching): E2E → API
Case sensitivity, injection handling, trimming and email case-folding are decided by the server. Typing the values into a browser adds nothing except UI-side trimming in TC-402. If Q-02 shows that the UI trims, add a Component check of the captured request body.

### 4.7 TC-306 (retry after failure): kept at E2E
A Component version would have to mock not only `/auth/login` but every call the home page makes with a fake token. That mocks the integration the test exists to prove, which section 8 of `playwright-best-practices` forbids.

### 4.8 TC-200 / TC-201 (route guards): kept at E2E
These are cross-page redirects in a fresh, unauthenticated context. They are P0/P1 security controls. The API side is covered separately (TC-202, TC-208).

## 5. Updates to the Scenario Doc's Findings

- **C-01 / F-02, partly resolved.** The live API returns `401 Unauthorized` for `GET /bookings` without a token (probe on 2026-12-09). The implementation protects the route; **the OpenAPI spec is incomplete**: it still declares security only on `GET /auth/me`. TC-208 is no longer *Clarification required*: expect 401. `/events` was not probed.
- **F-01** stands (TC-303 will document it).
- **F-03** stands. No E2E or API test can prove server-side logout because no revocation endpoint exists.

## 6. Anti-Patterns in Existing Tests

| # | Where | Problem | Recommendation |
|---|---|---|---|
| AP-1 | Suite as a whole | **Ice-cream cone:** 4 tests, all E2E against the live backend; 0 API, 0 component | Build the API and Component layers above first. They are faster and deterministic. |
| AP-2 | `tests/Home.spec.ts` test 1 | Duplicates TC-001 from `Login.spec.ts` with the same title | Delete it, or change it to assert only home-page content after login |
| AP-3 | `tests/Home.spec.ts` test 2 | Repeats the whole login flow, then calls `selectDilliDiwaliMela()` with **no assertion afterwards**, so the test passes even if navigation fails | Add an assertion on the event detail page (URL or heading) |
| AP-4 | `pages/HomePage.ts` | `dilliDiwaliMela` = `a[href="/events/285"]` with `.nth(1)`: a hard-coded database ID plus a positional index | Locate the event card by its visible title (best-practices sections 3–4 and 10) |
| AP-5 | `pages/HomePage.ts` | `selectDilliDiwaliMela()` calls `locator.click()` directly instead of `BasePage.click` | Use `this.click(...)` |
| AP-6 | `pages/LoginPage.ts` and `pages/HomePage.ts` | Logged-in navigation locators (`logoutButton`, logged-in email) are defined in **both** page objects, differently scoped; `Home.spec` asserts both copies | Move post-login nav locators to one place (`HomePage` or a shared nav component) |
| AP-7 | `tests/Login.spec.ts` test 2 | Comment says the user "signs in and lands on the home page" on the *invalid-credentials* test | Fix the comment |
| AP-8 | `test-data/testData.json` | Plain-text password committed, against best-practices section 9 | Read credentials from `.env` (`E2E_USER_EMAIL`/`E2E_USER_PASSWORD`) and keep only non-secret data in JSON. The account is a public demo, so the risk is low. |
| AP-9 | All logged-in tests | Every test logs in through the UI | Acceptable for now: token storage is unknown (TC-504). Once known, add an API-login fixture that seeds `storageState` for tests whose subject is *not* login. |

None of the existing tests tests validation, error codes or pure logic at E2E, so the other anti-patterns in the skill's checklist do not apply.

## 7. Infrastructure Needed by `/generate-tests`

1. **API base URL:** add `API_BASE_URL=https://api.eventhub.rahulshettyacademy.com/api` to `.env`, with that value as the fallback. Expose an `api` `APIRequestContext` fixture in `fixtures/baseFixture.ts` (`request.newContext({ baseURL })`), so specs keep importing only from the fixture.
2. **Folders:** `tests/api/`, `tests/component/`, `tests/unit/`. They stay under `testDir: ./tests`, so the current config picks them up.
3. **Route-mock helper:** typed `mockLogin(page, status, body, delayMs?)` in `utils/` (best-practices section 8). Before relying on it, verify with the browser that the frontend calls `**/api/auth/login` on the API host.
4. **TestData:** add entries for the wrong-password, short-password and other negative values, and update the `TestData` interface in `utils/TestDataReader.ts`.

## 8. Build Order

1. **P0:** TC-003, TC-001 (exists), TC-200, TC-300
2. **P1 API:** TC-004, TC-101, TC-202, TC-203, TC-208, TC-302
3. **P1 UI:** TC-100, TC-204, TC-205, TC-201, TC-207, TC-301 (exists)
4. **P2**, then **P3**
5. **Blocked** (TC-209, TC-405) and **Q-dependent** assertions stay as `test.fixme` with the reason in the title, until resolved.
