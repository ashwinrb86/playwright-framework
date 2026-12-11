import { test, expect } from '../fixtures/baseFixture';
import { TestDataReader } from '../utils/TestDataReader';

const { email, password } = TestDataReader.get('login');
const { invalidEmail, invalidPassword } = TestDataReader.get('invalidLogin');

test('Verify user can log in to EventHub with valid credentials', async ({ loginPage, page }) => {
    // Scenario: a registered user signs in and lands on the home page as a logged-in user.
    await loginPage.navigate();
    await expect(loginPage.heading).toBeVisible();
    await loginPage.login(email, password);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(loginPage.loggedInUser(email)).toBeVisible();
    await expect(loginPage.logoutButton).toBeVisible();
});



test('Verify user cannot log in to EventHub with invalid credentials', async ({ loginPage, page }) => {
    // Scenario: a registered user signs in and lands on the home page as a logged-in user.
    await loginPage.navigate();
    await expect(loginPage.heading).toBeVisible();
    await loginPage.login(invalidEmail, invalidPassword);
    await expect(page).toHaveURL(/\/login/);
    await expect(loginPage.errorMessage).toBeVisible();
});