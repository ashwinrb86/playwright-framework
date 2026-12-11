import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Page object for the EventHub sign-in page (BASE_URL + /login). */
export class LoginPage extends BasePage {
    readonly path = '/login';

    readonly heading: Locator;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly signInButton: Locator;

    // Toast shown after a failed sign-in attempt.
    readonly errorMessage: Locator;

    // Shown in the top navigation once the user is signed in.
    readonly logoutButton: Locator;

    constructor(page: Page) {
        super(page);
        this.heading = page.getByRole('heading', { name: 'Sign in to EventHub' });
        this.emailInput = page.getByLabel('Email');
        this.passwordInput = page.getByLabel('Password');
        this.signInButton = page.getByRole('button', { name: 'Sign In' });
        this.errorMessage = page.getByText('Invalid email or password', { exact: true });
        this.logoutButton = page.getByRole('navigation').getByRole('button', { name: 'Logout' });
    }

    /** Opens the login page unless another path is given. */
    override async navigate(path: string = this.path): Promise<void> {
        await super.navigate(path);
    }

    async login(email: string, password: string): Promise<void> {
        await this.fill(this.emailInput, email);
        await this.fill(this.passwordInput, password);
        await this.click(this.signInButton);
    }

    /** The signed-in user's email as shown in the top navigation. */
    loggedInUser(email: string): Locator {
        return this.page.getByRole('navigation').getByText(email, { exact: true });
    }
}
