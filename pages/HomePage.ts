

import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';


export class HomePage extends BasePage {
  ;
    readonly logoutButton: Locator;
     readonly userEmailDisplay: Locator;
     readonly dilliDiwaliMela : Locator;
    readonly heading: Locator;

    constructor(page: Page) {
        super(page);
        this.heading = page.getByRole('heading', { name: 'Discover & Book Amazing Events' });
        this.logoutButton = page.getByRole('button', { name: 'Logout' });
        this.userEmailDisplay = page.getByTestId('user-email-display');
        this.dilliDiwaliMela = page.locator('a[href="/events/285"]').nth(1);
    }

    async logout(): Promise<void> {
        await this.click(this.logoutButton);
    }

    async selectDilliDiwaliMela() {
        await this.dilliDiwaliMela.click();
    }
}

