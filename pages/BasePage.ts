import { Locator, Page } from '@playwright/test';

type ElementState = 'attached' | 'detached' | 'visible' | 'hidden';

/**
 * BasePage holds generic, application-agnostic browser actions.
 * Every page object extends this class. No locators for a specific
 * application and no assertions belong here.
 */
export class BasePage {
    constructor(protected readonly page: Page) {}

    /** Navigates to a path relative to the `baseURL` configured in playwright.config.ts. */
    async navigate(path: string = '/'): Promise<void> {
        await this.page.goto(path);
    }

    async click(locator: Locator): Promise<void> {
        await locator.click();
    }

    async fill(locator: Locator, value: string): Promise<void> {
        await locator.fill(value);
    }

    /**
     * Types text key by key, like a real user. Use instead of fill() for widgets that
     * react to keyboard events (e.g. autocomplete suggestion lists).
     */
    async type(locator: Locator, value: string): Promise<void> {
        await locator.clear();
        await locator.pressSequentially(value);
    }

    /** Returns the trimmed, visible text of an element. */
    async getText(locator: Locator): Promise<string> {
        return (await locator.innerText()).trim();
    }

    async isVisible(locator: Locator): Promise<boolean> {
        return locator.isVisible();
    }

    async isEnabled(locator: Locator): Promise<boolean> {
        return locator.isEnabled();
    }

    async check(locator: Locator): Promise<void> {
        await locator.check();
    }

    async uncheck(locator: Locator): Promise<void> {
        await locator.uncheck();
    }

    /** Selects a <select> option by its visible label. */
    async selectOption(locator: Locator, label: string): Promise<void> {
        await locator.selectOption({ label });
    }

    async hover(locator: Locator): Promise<void> {
        await locator.hover();
    }

    async scrollIntoView(locator: Locator): Promise<void> {
        await locator.scrollIntoViewIfNeeded();
    }

    /** Waits for an element to reach a state. Use only when no action/assertion auto-waits for you. */
    async waitForElement(locator: Locator, state: ElementState = 'visible'): Promise<void> {
        await locator.waitFor({ state });
    }

    /** Saves a full-page screenshot to test-results/screenshots/<name>.png. */
    async takeScreenshot(name: string): Promise<Buffer> {
        return this.page.screenshot({ path: `test-results/screenshots/${name}.png`, fullPage: true });
    }
}
