import type { Locator, Page } from '@playwright/test';

export interface ExpenseInput {
  title: string;
  amount: number;
  hasReceipt?: boolean;
}

export class ExpensesPage {
  readonly heading: Locator;
  readonly error: Locator;
  readonly emptyMessage: Locator;
  readonly rows: Locator;
  readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole('heading', { name: 'Notes de frais' });
    this.error = page.getByRole('alert');
    this.emptyMessage = page.getByText('Aucune note de frais');
    this.rows = page.locator('tbody').getByRole('row');
    this.submitButton = page.getByRole('button', { name: 'Envoyer' });
  }

  async goto() {
    await this.page.goto('/');
  }

  async submit({ title, amount, hasReceipt = false }: ExpenseInput) {
    await this.page.getByLabel('Libellé').fill(title);
    await this.page.getByLabel('Montant (MAD)').fill(String(amount));
    await this.page.getByLabel('Justificatif joint').setChecked(hasReceipt);
    await this.submitButton.click();
  }

  row(title: string) {
    return this.rows.filter({ hasText: title });
  }

  async approve(title: string) {
    await this.row(title).getByRole('button', { name: 'Approuver' }).click();
  }

  async reject(title: string) {
    await this.row(title).getByRole('button', { name: 'Refuser' }).click();
  }

  async logout() {
    await this.page.getByRole('button', { name: 'Se déconnecter' }).click();
  }
}
