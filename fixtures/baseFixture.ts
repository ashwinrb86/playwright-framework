import { test as base, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';

type PageFixtures = {
    loginPage: LoginPage;
    homePage: HomePage;
};

/**
 * Extends Playwright's `test` with page objects.
 * Each test receives fresh page objects bound to its own isolated `page`.
 */
export const test = base.extend<PageFixtures>({
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    homePage: async ({ page }, use) => {
        await use(new HomePage(page));
    },
});

export { expect };
