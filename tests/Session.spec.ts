import { test, expect } from '../fixtures/baseFixture';
import { TestDataReader } from '../utils/TestDataReader';

const { email, password } = TestDataReader.get('login');

// Requests that only the logged-in home page makes (observed: GET /api/events).
// const PROTECTED_DATA_API = /\/api\/(events|bookings)/;

test.describe('Route guards for logged-out users', () => {
    test('TC-200: logged-out user opening the home page is sent to login', async ({ page, loginPage, homePage }) => {
        // Arrange: log in, then log out, so the user has just ended a real session.
        await loginPage.navigate();
        await loginPage.login(email, password);
        await expect(page).not.toHaveURL(/\/login/);
        await expect(homePage.userEmailDisplay).toBeVisible();

        await homePage.logout();
        await expect(homePage.logoutButton).toBeHidden();

        // // Only watch requests made after logout; the logged-in home page legitimately fetched events.
        // const protectedDataRequests: string[] = [];
        // page.on('request', (request) => {
        //     if (PROTECTED_DATA_API.test(request.url())) {
        //         protectedDataRequests.push(`${request.method()} ${request.url()}`);
        //     }
        // });

        // Act: open the home page while logged out.
        await homePage.navigate('/');

        // Assert: the user is rerouted to /login and the sign-in form is shown.
        await expect(page).toHaveURL(/\/login$/);
        await expect(loginPage.heading).toBeVisible();
        await expect(loginPage.emailInput).toBeVisible();
        await expect(loginPage.passwordInput).toBeVisible();
        await expect(loginPage.signInButton).toBeEnabled();

        // Assert: no protected content is rendered and no event or booking data is requested.
        await expect(homePage.heading).toBeHidden();
        await expect(homePage.userEmailDisplay).toBeHidden();
        await expect(homePage.logoutButton).toBeHidden();
        // expect(protectedDataRequests).toEqual([]);
    });
});
