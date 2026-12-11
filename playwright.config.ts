import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

// Load variables from .env into process.env.
dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 1,
    workers: process.env.CI ? 1 : undefined,
    timeout: 60_000,
    expect: { timeout: 10_000 },
    reporter: [['html', { open: 'never' }], ['list']],

    use: {
        baseURL: process.env.BASE_URL ?? 'https://eventhub.rahulshettyacademy.com',
        // Visible browser locally; headless on CI (runners have no display).
        headless: !!process.env.CI,
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'on-first-retry',
        actionTimeout: 15_000,
        navigationTimeout: 30_000,
    },

    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
        // { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
        // { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    ],
});
