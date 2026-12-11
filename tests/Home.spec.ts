import { test, expect } from '../fixtures/baseFixture';
import { TestDataReader } from '../utils/TestDataReader';

const { email, password } = TestDataReader.get('login');

test('Verify user can log in to EventHub with valid credentials', async ({ loginPage, homePage, page }) => {
    // Scenario: a registered user signs in and lands on the home page as a logged-in user.
    await loginPage.navigate();
    await expect(loginPage.heading).toBeVisible();
    await loginPage.login(email, password);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(loginPage.loggedInUser(email)).toBeVisible();
    await expect(loginPage.logoutButton).toBeVisible();
    await expect(homePage.userEmailDisplay).toBeVisible();
    await expect(homePage.logoutButton).toBeVisible();
});


test('Verify user can log in and select Dilli Diwali Mela', async ({ loginPage, homePage, page }) => {
    // Scenario: a registered user signs in and lands on the home page as a logged-in user.
    await loginPage.navigate();
    await expect(loginPage.heading).toBeVisible();
    await loginPage.login(email, password);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(loginPage.loggedInUser(email)).toBeVisible();
    await expect(loginPage.logoutButton).toBeVisible();
    await expect(homePage.userEmailDisplay).toBeVisible();
    await expect(homePage.logoutButton).toBeVisible();
    await expect(homePage.dilliDiwaliMela).toBeVisible();
    await homePage.selectDilliDiwaliMela();
});
