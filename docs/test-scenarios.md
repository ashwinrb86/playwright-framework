# Functional Test Scenarios

## 1. Scope and Overview

- **Application:** EventHub, an event discovery and ticket booking practice app (Rahul Shetty Academy).
- **Requested scope:** Login page, `https://eventhub.rahulshettyacademy.com/login`. Also covers the dependencies that login gates: the session/token, protected pages, and logout.
- **Date of analysis:** 2026-12-08

### Sources inspected

| Short name used below | Source |
|---|---|
| **OpenAPI** | EventHub API specification v1.0.0, embedded in `https://api.eventhub.rahulshettyacademy.com/api/docs` (linked from the login page). Sections used: `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `components.schemas.AuthInput`, `components.schemas.AuthResponse`, `components.securitySchemes.bearerAuth`, and the security declarations of `/bookings` and `/events`. |
| **Live UI** | The live login page and the post-login home page, observed in a real browser (DOM and accessibility tree) during this session. |
| Existing tests | `tests/Login.spec.ts`, `tests/Home.spec.ts`, `pages/LoginPage.ts`, `pages/HomePage.ts` |

### Sources unavailable

- EventHub domain documentation (`eventhub-domain` skill, `business-rules.md`, `user-flows.md`): not present in this repository.
- EventHub frontend source (`frontend/app/`, `frontend/components/`) and backend source (`backend/src/services/`): not present. EventHub is a hosted third-party app.
- **Impact:** client-side validation messages, loading states, token storage and the logout implementation cannot be confirmed from code. Scenarios that depend on them are marked *Clarification required*.

## 2. Requirement and Domain Summary

### Features and workflows

- **Sign in:** the user enters email and password and submits. On success the API returns a JWT, and the UI takes the user to the home page (`/`) as a logged-in user.
- **Failed sign-in:** the user stays on `/login` and a notification appears with the text "Invalid email or password".
- **Session:** the JWT is sent as a Bearer token on later requests (OpenAPI). It is valid for 7 days.
- **Logout:** a Logout button appears in the top navigation after login. The API has **no** logout or token-revocation endpoint.
- **Navigation from login:** Register (`/register`), RahulShettyAcademy.com (new tab), API Documentation (new tab).

### Roles and permissions

- One role is documented: a **registered user**. Each registered user gets an isolated sandbox, and their events and bookings are private to their account (OpenAPI, `POST /auth/register` description).
- No admin or other roles are documented. The Live UI nevertheless shows an **"Admin"** menu to `student@example.com`; see section 7.

### Business rules (documented)

| ID | Rule | Source |
|---|---|---|
| BR-01 | `email` is required. | OpenAPI — `AuthInput.required` |
| BR-02 | `password` is required. | OpenAPI — `AuthInput.required` |
| BR-03 | `email` must be a valid email format. | OpenAPI — `AuthInput.email.format: email` |
| BR-04 | `password` must be at least 6 characters. | OpenAPI — `AuthInput.password.minLength: 6` |
| BR-05 | Valid credentials return `200` with `success: true`, a JWT `token` and `user {id, email}`. | OpenAPI — `POST /auth/login` 200, `AuthResponse` |
| BR-06 | Wrong password or a validation error returns `400` (example error: "Invalid credentials"). | OpenAPI — `POST /auth/login` 400 |
| BR-07 | An email with no account returns `404` (example error: "User not found"). | OpenAPI — `POST /auth/login` 404 |
| BR-08 | The token is valid for 7 days and must be sent as `Authorization: Bearer <token>` on protected routes. | OpenAPI — `AuthResponse.token` description |
| BR-09 | `GET /auth/me` returns `401 Unauthorized` for a missing or invalid token. | OpenAPI — `GET /auth/me` 401 |
| BR-10 | Events and bookings are private to the account that owns them. | OpenAPI — `POST /auth/register` description |

### Discovered UI behaviour (not documented as requirements)

| ID | Behaviour | Source |
|---|---|---|
| UI-01 | Login form shows heading "Sign in to EventHub", subtitle "Enter your credentials to continue", Email field (placeholder `you@email.com`, type `email`), Password field (type `password`) and an enabled "Sign In" submit button. The form sets `novalidate`. | Live UI — `/login` |
| UI-02 | A logged-out user opening `/` is redirected to `/login`. | Live UI |
| UI-03 | A successful login goes to `/`. The navigation shows Home, Events, My Bookings, API Docs, Admin, the user's email and Logout, and the heading reads "Discover & Book Amazing Events". | Live UI |
| UI-04 | Login with an unregistered email stays on `/login` and shows a notification "Invalid email or password" with a × (Dismiss) button. Both fields keep their values. | Live UI |
| UI-05 | The "Register" link points to `/register`. "RahulShettyAcademy.com" and "API Documentation (Swagger)" open in a new tab (`target=_blank`). | Live UI |

## 3. Scenario Index

| ID | Title | Category | Priority | Layer |
|---|---|---|---|---|
| TC-001 | Successful login with valid credentials | Happy Path | P0 | E2E |
| TC-002 | Successful login by pressing Enter | Happy Path | P2 | E2E |
| TC-003 | Login API returns token and user identity | Happy Path | P0 | API |
| TC-004 | Issued token is accepted by /auth/me | Happy Path | P1 | API |
| TC-005 | Register link opens the registration page | Happy Path | P3 | E2E |
| TC-100 | Email and password are mandatory on the login form | Business Rule | P1 | E2E |
| TC-101 | Login API rejects missing fields with a validation error | Business Rule | P1 | API |
| TC-102 | Email must be in a valid format | Business Rule | P2 | E2E |
| TC-103 | Password shorter than 6 characters fails validation | Business Rule | P2 | API |
| TC-104 | Issued token expires 7 days after login | Business Rule | P2 | Unit |
| TC-200 | Logged-out user opening the home page is sent to login | Security | P0 | E2E |
| TC-201 | Logged-out user opening /bookings is sent to login | Security | P1 | E2E |
| TC-202 | /auth/me rejects a request without a token | Security | P1 | API |
| TC-203 | /auth/me rejects a tampered token | Security | P1 | API |
| TC-204 | Login page does not reveal whether an email is registered | Security | P1 | E2E |
| TC-205 | Password is masked while typing | Security | P1 | Component |
| TC-206 | Credentials are not exposed in the URL | Security | P2 | E2E |
| TC-207 | Logout ends the session in the UI | Security | P1 | E2E |
| TC-208 | Bookings API does not return data without a token | Security | P1 | API |
| TC-209 | A user cannot read another user's bookings | Security | P1 | API |
| TC-300 | Registered email with wrong password is rejected | Negative | P0 | E2E |
| TC-301 | Unregistered email is rejected | Negative | P1 | E2E |
| TC-302 | Login API returns 400 for a wrong password | Negative | P1 | API |
| TC-303 | Login API returns 404 for an unregistered email | Negative | P2 | API |
| TC-304 | Password with wrong letter case is rejected | Negative | P2 | E2E |
| TC-305 | Injection-style input is rejected safely | Negative | P2 | E2E |
| TC-306 | User can log in after a failed attempt | Negative | P2 | E2E |
| TC-307 | Login API unavailable during sign-in | Negative | P2 | Component |
| TC-400 | Password of exactly 6 characters passes validation | Edge Case | P3 | API |
| TC-401 | Whitespace-only email and password | Edge Case | P2 | E2E |
| TC-402 | Valid email with leading/trailing spaces | Edge Case | P3 | E2E |
| TC-403 | Valid email in uppercase | Edge Case | P3 | E2E |
| TC-404 | Repeated Sign In clicks during one request | Edge Case | P3 | E2E |
| TC-405 | Expired token is rejected | Edge Case | P2 | API |
| TC-406 | Logged-in user opens /login | Edge Case | P3 | E2E |
| TC-500 | Initial state of the login form | UI State | P2 | Component |
| TC-501 | Error notification after a failed login | UI State | P2 | E2E |
| TC-502 | Error notification can be dismissed | UI State | P3 | Component |
| TC-503 | Field values after a failed login | UI State | P3 | Component |
| TC-504 | Session persists after browser refresh | UI State | P2 | E2E |
| TC-505 | Loading state while signing in | UI State | P3 | Component |
| TC-506 | External links open in a new tab | UI State | P3 | Component |

## 4. Functional Test Scenarios

Test account (provided by the user): `student@example.com` / `secret123`.

### Login

#### Happy Path

### TC-001: Successful login with valid credentials
**Category**: Happy Path
**Priority**: P0 — signing in is the gateway to every booking journey.
**Preconditions**: User is logged out; `/login` is open.
**Steps**:
1. Enter `student@example.com` in Email.
2. Enter `secret123` in Password.
3. Click Sign In.
**Expected Results**:
- The browser navigates to `/`.
- The top navigation shows `student@example.com` and a Logout button.
- Heading "Discover & Book Amazing Events" is displayed.
**Business Rule**: BR-05 (OpenAPI — `POST /auth/login` 200); UI-03 (Live UI).
**Suggested Layer**: E2E
**Evidence**: Discovered behaviour

### TC-002: Successful login by pressing Enter
**Category**: Happy Path
**Priority**: P2 — common keyboard path; the button path is covered by TC-001.
**Preconditions**: User is logged out; `/login` is open.
**Steps**:
1. Enter `student@example.com` in Email.
2. Enter `secret123` in Password.
3. Press Enter while focus is in Password.
**Expected Results**:
- The form submits and the result matches TC-001.
**Business Rule**: UI-01 (Sign In is a `type="submit"` button inside a `<form>`).
**Suggested Layer**: E2E
**Evidence**: Assumption — standard form-submit behaviour; not exercised.

### TC-003: Login API returns token and user identity
**Category**: Happy Path
**Priority**: P0 — every authenticated call depends on this token.
**Preconditions**: Account `student@example.com` exists.
**Steps**:
1. Send `POST /auth/login` with body `{"email":"student@example.com","password":"secret123"}`.
**Expected Results**:
- Status `200`.
- Body has `success: true`, a non-empty `token`, and `user.email` = `student@example.com` with a numeric `user.id`.
**Business Rule**: BR-05 (OpenAPI — `POST /auth/login`, `AuthResponse`).
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-004: Issued token is accepted by /auth/me
**Category**: Happy Path
**Priority**: P1 — proves the issued token identifies the right user.
**Preconditions**: A token obtained as in TC-003.
**Steps**:
1. Send `GET /auth/me` with header `Authorization: Bearer <token>`.
**Expected Results**:
- Status `200`.
- The returned identity has email `student@example.com`.
**Business Rule**: BR-08, BR-09 (OpenAPI — `GET /auth/me`).
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-005: Register link opens the registration page
**Category**: Happy Path
**Priority**: P3 — secondary navigation.
**Preconditions**: `/login` is open.
**Steps**:
1. Click "Register" in "Don't have an account? Register".
**Expected Results**:
- The browser navigates to `/register` in the same tab.
**Business Rule**: UI-05 (Live UI).
**Suggested Layer**: E2E
**Evidence**: Discovered behaviour

#### Business Rules

### TC-100: Email and password are mandatory on the login form
**Category**: Business Rule
**Priority**: P1 — the required-field rule must hold before any request is trusted.
**Preconditions**: User is logged out; `/login` is open.
**Steps**:
1. Run three variants: (a) both fields empty; (b) Email empty, Password `secret123`; (c) Email `student@example.com`, Password empty.
2. Click Sign In for each variant.
**Expected Results**:
- In every variant the user is not logged in and stays on `/login`.
- Feedback identifies the missing field(s).
**Business Rule**: BR-01, BR-02 (OpenAPI — `AuthInput.required`).
**Suggested Layer**: E2E
**Evidence**: Documented rule. The UI message text and placement are *Clarification required*: the form sets `novalidate`, so browser messages are disabled and the app's own messages were not observed.

### TC-101: Login API rejects missing fields with a validation error
**Category**: Business Rule
**Priority**: P1 — the server-side check must not depend on the UI.
**Preconditions**: None.
**Steps**:
1. Send `POST /auth/login` with `{}`.
2. Send `POST /auth/login` with only `{"email":"student@example.com"}`.
3. Send `POST /auth/login` with only `{"password":"secret123"}`.
**Expected Results**:
- Each request returns `400` with `success: false`.
- No `token` is returned.
**Business Rule**: BR-01, BR-02, BR-06 (OpenAPI — `POST /auth/login` 400 "Wrong password or validation error"; `ValidationErrorResponse`).
**Suggested Layer**: API
**Evidence**: Documented rule. The exact body shape (`"Validation failed"` with `details[]`, or `"Invalid credentials"`) is *Clarification required*: the login 400 example shows only "Invalid credentials".

### TC-102: Email must be in a valid format
**Category**: Business Rule
**Priority**: P2 — invalid formats cannot authenticate anyway; this checks the user gets correct feedback.
**Preconditions**: `/login` is open.
**Steps**:
1. Enter each value in Email, one per run: `studentexample.com`, `student@`, `@example.com`.
2. Enter `secret123` in Password and click Sign In.
**Expected Results**:
- The user is not logged in and stays on `/login`.
- Feedback indicates that the email is invalid.
**Business Rule**: BR-03 (OpenAPI — `AuthInput.email.format: email`).
**Suggested Layer**: E2E
**Evidence**: Documented rule. The UI message text is *Clarification required*.

### TC-103: Password shorter than 6 characters fails validation
**Category**: Business Rule
**Priority**: P2
**Preconditions**: None.
**Steps**:
1. Send `POST /auth/login` with `{"email":"student@example.com","password":"12345"}` (5 characters).
**Expected Results**:
- Status `400`, `success: false`, no token.
**Business Rule**: BR-04 (OpenAPI — `AuthInput.password.minLength: 6`).
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-104: Issued token expires 7 days after login
**Category**: Business Rule
**Priority**: P2 — limits how long a leaked token stays usable.
**Preconditions**: A token obtained as in TC-003.
**Steps**:
1. Decode the JWT payload (without verifying the signature).
2. Compare `exp` with `iat`.
**Expected Results**:
- `exp − iat` = 7 days (604 800 seconds).
**Business Rule**: BR-08 (OpenAPI — `AuthResponse.token`: "valid for 7 days").
**Suggested Layer**: Unit
**Evidence**: Documented rule

#### Security

### TC-200: Logged-out user opening the home page is sent to login
**Category**: Security
**Priority**: P0 — protected content must not render for anonymous users.
**Preconditions**: A fresh browser session with no stored login.
**Steps**:
1. Open `https://eventhub.rahulshettyacademy.com/`.
**Expected Results**:
- The browser ends on `/login` and the sign-in form is shown.
- No event or booking data is displayed.
**Business Rule**: UI-02 (Live UI).
**Suggested Layer**: E2E
**Evidence**: Discovered behaviour

### TC-201: Logged-out user opening /bookings is sent to login
**Category**: Security
**Priority**: P1 — booking data is private (BR-10).
**Preconditions**: A fresh browser session with no stored login.
**Steps**:
1. Open `https://eventhub.rahulshettyacademy.com/bookings` directly.
**Expected Results**:
- The user is redirected to `/login`, and no booking list is displayed.
**Business Rule**: BR-10 (OpenAPI); UI-02 shows the redirect pattern for `/`.
**Suggested Layer**: E2E
**Evidence**: Clarification required — the redirect has been observed only for `/`.

### TC-202: /auth/me rejects a request without a token
**Category**: Security
**Priority**: P1
**Preconditions**: None.
**Steps**:
1. Send `GET /auth/me` with no Authorization header.
**Expected Results**:
- Status `401`, body `success: false`, `error: "Unauthorized"`.
**Business Rule**: BR-09 (OpenAPI — `GET /auth/me` 401).
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-203: /auth/me rejects a tampered token
**Category**: Security
**Priority**: P1 — a forged identity must not be accepted.
**Preconditions**: A valid token from TC-003.
**Steps**:
1. Change one character in the token's signature segment.
2. Send `GET /auth/me` with `Authorization: Bearer <tampered token>`.
**Expected Results**:
- Status `401`, and no user identity is returned.
**Business Rule**: BR-09 (OpenAPI — "Missing or invalid token").
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-204: Login page does not reveal whether an email is registered
**Category**: Security
**Priority**: P1 — prevents attackers from finding valid accounts through the UI.
**Preconditions**: `/login` is open.
**Steps**:
1. Log in with `student@example.com` / `wrongpass1` and note the message.
2. Log in with `invalidemail@example.com` / `invalidpwd123` and note the message.
**Expected Results**:
- Both attempts show the same message, "Invalid email or password", in the same place.
**Business Rule**: UI-04 (Live UI, unregistered-email case). BR-06 and BR-07 show that the API itself returns *different* responses (400 vs 404).
**Suggested Layer**: E2E
**Evidence**: Clarification required — the message has been observed only for the unregistered email. See finding F-01 in section 7.

### TC-205: Password is masked while typing
**Category**: Security
**Priority**: P1 — protects against someone reading the screen over the user's shoulder.
**Preconditions**: `/login` is open.
**Steps**:
1. Type `secret123` in Password.
**Expected Results**:
- Characters are shown masked; the plain-text value is never displayed.
**Business Rule**: UI-01 (Password input has `type="password"`).
**Suggested Layer**: Component
**Evidence**: Discovered behaviour

### TC-206: Credentials are not exposed in the URL
**Category**: Security
**Priority**: P2
**Preconditions**: `/login` is open.
**Steps**:
1. Log in with `student@example.com` / `wrongpass1`.
2. Inspect the address bar and browser history entry.
**Expected Results**:
- The URL remains `/login` with no email or password in the query string.
**Business Rule**: UI-01 (submission through the app's form handler); BR-05 (credentials sent as a JSON request body).
**Suggested Layer**: E2E
**Evidence**: Assumption — not exercised.

### TC-207: Logout ends the session in the UI
**Category**: Security
**Priority**: P1 — on shared machines, the next user must not inherit the session.
**Preconditions**: User is logged in (TC-001).
**Steps**:
1. Click Logout in the top navigation.
2. Open `/bookings` directly.
3. Press the browser Back button.
**Expected Results**:
- After step 1 the user is on `/login`.
- Steps 2 and 3 do not show booking data; the user is sent to `/login`.
**Business Rule**: UI-03 (Logout button present after login). The API has no logout endpoint (OpenAPI).
**Suggested Layer**: E2E
**Evidence**: Clarification required — post-logout behaviour not observed. See finding F-03.

### TC-208: Bookings API does not return data without a token
**Category**: Security
**Priority**: P1 — data exposure if bookings can be read anonymously.
**Preconditions**: None.
**Steps**:
1. Send `GET /bookings` with no Authorization header.
**Expected Results**:
- The request is rejected (expected `401`), and no booking records are returned.
**Business Rule**: BR-08 ("Pass as Authorization header on all protected routes") and BR-10 (bookings private per account).
**Suggested Layer**: API
**Evidence**: Clarification required — the OpenAPI spec declares no security on `/bookings` and lists no 401 response for it. This conflicts with BR-08 and BR-10; see finding F-02.

### TC-209: A user cannot read another user's bookings
**Category**: Security
**Priority**: P1 — cross-account data leak.
**Preconditions**: Two registered accounts, A and B; account B has at least one booking with known `id` and booking `ref`.
**Steps**:
1. Log in as A and obtain A's token.
2. Send `GET /bookings` with A's token.
3. Send `GET /bookings/{id}` and `GET /bookings/ref/{ref}` for B's booking with A's token.
**Expected Results**:
- Step 2 returns none of B's bookings.
- Step 3 returns `404` (or another rejection) and none of B's booking details.
**Business Rule**: BR-10 (OpenAPI — `POST /auth/register`: "events and bookings are private to their account").
**Suggested Layer**: API
**Evidence**: Documented rule. **Blocked** until a second test account is available.

#### Negative/Error

### TC-300: Registered email with wrong password is rejected
**Category**: Negative
**Priority**: P0 — core authentication control.
**Preconditions**: User is logged out; `/login` is open.
**Steps**:
1. Enter `student@example.com` and `wrongpass1`.
2. Click Sign In.
**Expected Results**:
- The user stays on `/login` and is not logged in.
- An error notification is shown.
**Business Rule**: BR-06 (OpenAPI — 400 "Wrong password").
**Suggested Layer**: E2E
**Evidence**: Documented rule. The UI message text for this case is *Clarification required* (see TC-204).

### TC-301: Unregistered email is rejected
**Category**: Negative
**Priority**: P1
**Preconditions**: User is logged out; `/login` is open.
**Steps**:
1. Enter `invalidemail@example.com` and `invalidpwd123`.
2. Click Sign In.
**Expected Results**:
- The user stays on `/login` and is not logged in.
- The notification "Invalid email or password" is shown.
**Business Rule**: BR-07 (OpenAPI); UI-04 (Live UI).
**Suggested Layer**: E2E
**Evidence**: Discovered behaviour. Already automated in `tests/Login.spec.ts`.

### TC-302: Login API returns 400 for a wrong password
**Category**: Negative
**Priority**: P1
**Preconditions**: Account `student@example.com` exists.
**Steps**:
1. Send `POST /auth/login` with `{"email":"student@example.com","password":"wrongpass1"}`.
**Expected Results**:
- Status `400`, `success: false`, `error` = "Invalid credentials", and no `token`.
**Business Rule**: BR-06 (OpenAPI — `POST /auth/login` 400).
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-303: Login API returns 404 for an unregistered email
**Category**: Negative
**Priority**: P2
**Preconditions**: `nobody.unregistered@example.com` has no account.
**Steps**:
1. Send `POST /auth/login` with `{"email":"nobody.unregistered@example.com","password":"secret123"}`.
**Expected Results**:
- Status `404`, `success: false`, `error` = "User not found", and no `token`.
**Business Rule**: BR-07 (OpenAPI — `POST /auth/login` 404).
**Suggested Layer**: API
**Evidence**: Documented rule. Note: this documented behaviour is itself the account-enumeration risk in finding F-01.

### TC-304: Password with wrong letter case is rejected
**Category**: Negative
**Priority**: P2
**Preconditions**: `/login` is open.
**Steps**:
1. Enter `student@example.com` and `SECRET123`.
2. Click Sign In.
**Expected Results**:
- Login is rejected; the user stays on `/login` with an error notification.
**Business Rule**: BR-06.
**Suggested Layer**: E2E
**Evidence**: Assumption — case-sensitive passwords are not documented.

### TC-305: Injection-style input is rejected safely
**Category**: Negative
**Priority**: P2
**Preconditions**: `/login` is open.
**Steps**:
1. Enter `' OR '1'='1` in Email and in Password.
2. Click Sign In.
**Expected Results**:
- The user is not logged in and stays on `/login`.
- No stack trace, SQL text or other technical error detail is shown.
**Business Rule**: BR-03 (email format), BR-06.
**Suggested Layer**: E2E
**Evidence**: Assumption — expected safe-failure behaviour; not documented.

### TC-306: User can log in after a failed attempt
**Category**: Negative
**Priority**: P2 — recovery path.
**Preconditions**: `/login` is open.
**Steps**:
1. Log in with `student@example.com` / `wrongpass1`; wait for the error notification.
2. Replace the password with `secret123` and click Sign In.
**Expected Results**:
- The second attempt succeeds exactly as in TC-001.
**Business Rule**: BR-05, BR-06.
**Suggested Layer**: E2E
**Evidence**: Assumption — no lockout is documented after one failure.

### TC-307: Login API unavailable during sign-in
**Category**: Negative
**Priority**: P2
**Preconditions**: `/login` is open; the `POST /auth/login` request is made to fail (network error or `500`).
**Steps**:
1. Enter valid credentials and click Sign In.
**Expected Results**:
- The user stays on `/login`, sees an error notification, and can retry.
- The page does not hang or show a technical error.
**Business Rule**: None documented.
**Suggested Layer**: Component
**Evidence**: Clarification required — no documented or observed error state for API failure.

#### Edge Cases

### TC-400: Password of exactly 6 characters passes validation
**Category**: Edge Case
**Priority**: P3 — boundary of BR-04.
**Preconditions**: None.
**Steps**:
1. Send `POST /auth/login` with `{"email":"student@example.com","password":"abcdef"}` (6 characters, wrong password).
**Expected Results**:
- Status `400` with `error` = "Invalid credentials", **not** a validation error. This shows the minimum-length check passed and the password was checked as a credential.
**Business Rule**: BR-04, BR-06 (OpenAPI).
**Suggested Layer**: API
**Evidence**: Documented rule

### TC-401: Whitespace-only email and password
**Category**: Edge Case
**Priority**: P2
**Preconditions**: `/login` is open.
**Steps**:
1. Enter three spaces in Email and three spaces in Password.
2. Click Sign In.
**Expected Results**:
- The user is not logged in, and the values are treated as missing or invalid.
**Business Rule**: BR-01, BR-02, BR-03.
**Suggested Layer**: E2E
**Evidence**: Clarification required — trimming behaviour is not documented.

### TC-402: Valid email with leading/trailing spaces
**Category**: Edge Case
**Priority**: P3
**Preconditions**: `/login` is open.
**Steps**:
1. Enter `  student@example.com  ` and `secret123`.
2. Click Sign In.
**Expected Results**:
- Record the behaviour: spaces are either trimmed and login succeeds, or login is rejected.
**Business Rule**: BR-03.
**Suggested Layer**: E2E
**Evidence**: Clarification required — the intended behaviour must be confirmed.

### TC-403: Valid email in uppercase
**Category**: Edge Case
**Priority**: P3
**Preconditions**: `/login` is open.
**Steps**:
1. Enter `STUDENT@EXAMPLE.COM` and `secret123`.
2. Click Sign In.
**Expected Results**:
- Record whether the email match is case-insensitive (login succeeds) or not.
**Business Rule**: BR-05.
**Suggested Layer**: E2E
**Evidence**: Clarification required

### TC-404: Repeated Sign In clicks during one request
**Category**: Edge Case
**Priority**: P3
**Preconditions**: `/login` is open; network throttled so the request takes at least 2 seconds.
**Steps**:
1. Enter valid credentials.
2. Click Sign In three times quickly.
**Expected Results**:
- The user is logged in once and lands on `/`, with no error notification.
**Business Rule**: None documented.
**Suggested Layer**: E2E
**Evidence**: Clarification required

### TC-405: Expired token is rejected
**Category**: Edge Case
**Priority**: P2 — enforces BR-08 at the boundary.
**Preconditions**: A token older than 7 days, or one issued by a test environment with a shortened lifetime.
**Steps**:
1. Send `GET /auth/me` with the expired token.
**Expected Results**:
- Status `401`.
**Business Rule**: BR-08, BR-09.
**Suggested Layer**: API
**Evidence**: Assumption — an expired token is treated as "invalid" under BR-09. How the UI handles an expired session is *Clarification required*.

### TC-406: Logged-in user opens /login
**Category**: Edge Case
**Priority**: P3
**Preconditions**: User is logged in.
**Steps**:
1. Open `/login` directly.
**Expected Results**:
- Record the behaviour: the user is either redirected to `/` or shown the form while staying logged in.
**Business Rule**: None documented.
**Suggested Layer**: E2E
**Evidence**: Clarification required

#### UI State

### TC-500: Initial state of the login form
**Category**: UI State
**Priority**: P2
**Preconditions**: Logged out; `/login` is opened.
**Steps**:
1. Observe the form without interacting.
**Expected Results**:
- Heading "Sign in to EventHub" and subtitle "Enter your credentials to continue" are shown.
- The Email field is labelled "Email", has placeholder `you@email.com`, and is empty.
- The Password field is labelled "Password", has a masked placeholder, and is empty.
- The "Sign In" button is visible and enabled.
**Business Rule**: UI-01 (Live UI).
**Suggested Layer**: Component
**Evidence**: Discovered behaviour

### TC-501: Error notification after a failed login
**Category**: UI State
**Priority**: P2
**Preconditions**: `/login` is open.
**Steps**:
1. Log in with `invalidemail@example.com` / `invalidpwd123`.
**Expected Results**:
- A notification with the text "Invalid email or password", a ✕ icon and a × Dismiss button appears.
**Business Rule**: UI-04 (Live UI).
**Suggested Layer**: E2E
**Evidence**: Discovered behaviour

### TC-502: Error notification can be dismissed
**Category**: UI State
**Priority**: P3
**Preconditions**: The notification from TC-501 is visible.
**Steps**:
1. Click the × (Dismiss) button.
**Expected Results**:
- The notification closes, and the form stays usable.
**Business Rule**: UI-04 (Dismiss button present).
**Suggested Layer**: Component
**Evidence**: Clarification required — the button exists, but its effect and any auto-dismiss timing were not observed.

### TC-503: Field values after a failed login
**Category**: UI State
**Priority**: P3
**Preconditions**: `/login` is open.
**Steps**:
1. Log in with `invalidemail@example.com` / `invalidpwd123`.
2. Observe both fields after the notification appears.
**Expected Results**:
- Email and Password keep the entered values (current behaviour).
**Business Rule**: UI-04 (Live UI).
**Suggested Layer**: Component
**Evidence**: Discovered behaviour — confirm with the product owner whether the password should be cleared (Q-04).

### TC-504: Session persists after browser refresh
**Category**: UI State
**Priority**: P2
**Preconditions**: User is logged in.
**Steps**:
1. Press F5 on `/`.
**Expected Results**:
- The user stays logged in; the email and Logout button are still in the navigation.
**Business Rule**: BR-08 (token valid for 7 days).
**Suggested Layer**: E2E
**Evidence**: Clarification required — client-side token storage was not observed.

### TC-505: Loading state while signing in
**Category**: UI State
**Priority**: P3
**Preconditions**: `/login` is open; network throttled.
**Steps**:
1. Enter valid credentials and click Sign In.
2. Observe the button before the response arrives.
**Expected Results**:
- Record whether a loading indicator appears or the button is disabled while the request is in flight.
**Business Rule**: None documented.
**Suggested Layer**: Component
**Evidence**: Clarification required

### TC-506: External links open in a new tab
**Category**: UI State
**Priority**: P3
**Preconditions**: `/login` is open.
**Steps**:
1. Click "RahulShettyAcademy.com".
2. Return to the login tab and click "API Documentation (Swagger)".
**Expected Results**:
- Step 1 opens `https://rahulshettyacademy.com` in a new tab.
- Step 2 opens `https://api.eventhub.rahulshettyacademy.com/api/docs` in a new tab.
- The login page stays open in the original tab.
**Business Rule**: UI-05 (Live UI).
**Suggested Layer**: Component
**Evidence**: Discovered behaviour

## 5. Requirement and Rule Traceability

| Rule | Source | Scenario IDs | Coverage status |
|---|---|---|---|
| BR-01 Email required | OpenAPI — `AuthInput` | TC-100, TC-101, TC-401 | Covered |
| BR-02 Password required | OpenAPI — `AuthInput` | TC-100, TC-101, TC-401 | Covered |
| BR-03 Email format | OpenAPI — `AuthInput.email` | TC-102, TC-305, TC-402 | Covered |
| BR-04 Password min length 6 | OpenAPI — `AuthInput.password` | TC-103, TC-400 | Covered |
| BR-05 Valid login returns token + user | OpenAPI — `POST /auth/login` 200 | TC-001, TC-003, TC-306, TC-403 | Covered |
| BR-06 Wrong password → 400 | OpenAPI — `POST /auth/login` 400 | TC-300, TC-302, TC-304, TC-306 | Covered |
| BR-07 Unknown email → 404 | OpenAPI — `POST /auth/login` 404 | TC-301, TC-303, TC-204 | Covered |
| BR-08 Bearer token, valid 7 days | OpenAPI — `AuthResponse.token` | TC-004, TC-104, TC-405, TC-504 | Partially covered (UI expiry handling unknown) |
| BR-09 /auth/me 401 for missing/invalid token | OpenAPI — `GET /auth/me` | TC-202, TC-203, TC-405 | Covered |
| BR-10 Bookings/events private per account | OpenAPI — `POST /auth/register` | TC-201, TC-208, TC-209 | Partially covered (TC-209 blocked: no second account) |
| UI-01 Login form elements | Live UI | TC-500, TC-205, TC-002 | Covered |
| UI-02 Logged-out redirect to /login | Live UI | TC-200, TC-201 | Covered |
| UI-03 Logged-in landing state | Live UI | TC-001, TC-207 | Covered |
| UI-04 Failed-login notification | Live UI | TC-301, TC-501, TC-502, TC-503 | Covered |
| UI-05 Login page links | Live UI | TC-005, TC-506 | Covered |
| Account lockout / rate limiting | Not documented | — | Blocked (no evidence of intended behaviour) |
| Email/password maximum length | Not documented | — | Blocked (no limit defined; no boundary invented) |
| Password reset | Not present in UI or API | — | Not applicable |

## 6. Coverage Summary

### Features and flows reviewed

Sign in (UI and API), failed sign-in, required-field and format validation, token issuance and validation, session persistence, logout, protected-route access, login page navigation.

### Six-lens coverage

| Lens | Applied | Scenarios |
|---|---|---|
| Happy Path | Yes | 5 |
| Business Rules | Yes | 5 |
| Security | Yes | 10 |
| Negative/Error | Yes | 8 |
| Edge Cases | Yes | 7 |
| UI State | Yes | 7 |
| **Total** | | **42** |

Responsive layout was not covered: no responsive requirement is documented for the login page.

### By priority

| Priority | Count |
|---|---|
| P0 | 4 |
| P1 | 13 |
| P2 | 15 |
| P3 | 10 |

### By suggested layer

| Layer | Count |
|---|---|
| E2E | 22 |
| API | 12 |
| Component | 7 |
| Unit | 1 |

### By evidence

| Evidence | Count |
|---|---|
| Documented rule | 14 |
| Discovered behaviour | 9 |
| Assumption | 6 |
| Clarification required | 13 |

### Existing automated coverage (evidence only, not proof of correctness)

| Scenario | Existing test |
|---|---|
| TC-001 | `tests/Login.spec.ts` — "Verify user can log in to EventHub with valid credentials"; the same test is duplicated in `tests/Home.spec.ts`. |
| TC-301 | `tests/Login.spec.ts` — "Verify user cannot log in to EventHub with invalid credentials". |

All other scenarios have no automated test yet.

### Not covered / limitations

- **Account lockout and rate limiting:** no documented behaviour, so no scenario was designed.
- **Maximum field lengths:** not defined, so no numeric boundary was invented.
- **TC-209:** blocked until a second test account exists.
- **Missing sources:** no domain documentation, frontend source or backend source. UI-only behaviour (validation messages, loading state, token storage, logout) rests on observation, not code.

## 7. Assumptions and Clarifications

### Assumptions

- A-01: `student@example.com` / `secret123` is an active account (provided by the user).
- A-02: Passwords are case-sensitive and are not trimmed (TC-304).
- A-03: Pressing Enter submits the form (TC-002).
- A-04: An expired token counts as an "invalid token" under BR-09 (TC-405).
- A-05: One failed attempt does not lock the account (TC-306).

### Conflicting evidence

- **C-01 — Protected routes vs API spec.** `AuthResponse.token` says to pass the token "on all protected routes", and `POST /auth/register` says bookings and events are private per account. Yet the spec declares **no security** on any `/bookings` or `/events` operation and lists no `401` response for them. The intended behaviour (BR-08, BR-10) is kept as the expected result in TC-208 and TC-209.

### Questions requiring product or engineering input

- Q-01: What validation messages should appear for empty fields and an invalid email format? Where should they appear (inline or notification)? (TC-100, TC-102)
- Q-02: Is email matching case-insensitive, and are leading/trailing spaces trimmed? (TC-402, TC-403)
- Q-03: What should a logged-in user see when opening `/login`? (TC-406)
- Q-04: Should the password field be cleared after a failed login? (TC-503)
- Q-05: Does the error notification close automatically, and after how long? (TC-502)
- Q-06: Is there any lockout or rate limiting after repeated failed logins?
- Q-07: The "Admin" menu is visible to `student@example.com`, but no admin role is documented. Is it intended for all users?

### Suspected implementation or security gaps

- **F-01 — Account enumeration through the API.** `POST /auth/login` returns `404 "User not found"` for an unknown email and `400 "Invalid credentials"` for a wrong password (BR-06, BR-07). Anyone can therefore find out which emails are registered. The UI shows a generic message for the unknown-email case, but the API response is visible to any client.
- **F-02 — Bookings and events endpoints not declared as protected.** See C-01. If the implementation matches the spec, booking data may be readable without a token (TC-208).
- **F-03 — No server-side logout.** There is no logout or token-revocation endpoint, and tokens are valid for 7 days. A token captured before logout probably stays usable until it expires. This needs engineering confirmation.
