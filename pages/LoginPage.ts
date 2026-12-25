import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly error: Locator;
  readonly heading: Locator;

  constructor(private readonly page: Page) {
    this.error = page.getByRole('alert');
    this.heading = page.getByRole('heading', { name: 'Connexion' });
  }

  async goto() {
    await this.page.goto('/');
  }

  async login(email: string, password: string) {
    await this.page.getByLabel('E-mail').fill(email);
    await this.page.getByLabel('Mot de passe').fill(password);
    await this.page.getByRole('button', { name: 'Se connecter' }).click();
  }
}
