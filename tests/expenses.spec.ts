import { test, expect } from './fixtures';

test.describe('Saisie d’une note de frais', () => {
  test('une note valide apparaît en attente et reste après rechargement', async ({ expenses, employeePage }) => {
    await expect(expenses.emptyMessage).toBeVisible();
    await expenses.submit({ title: 'Taxi', amount: 85.5 });
    await expect(expenses.row('Taxi')).toContainText('85.50 MAD');
    await expect(expenses.row('Taxi')).toContainText('En attente');

    await employeePage.reload();
    await expect(expenses.rows).toHaveCount(1);
  });

  const accepted = [
    { amount: 0.01, hasReceipt: false },
    { amount: 500, hasReceipt: false },
    { amount: 500.01, hasReceipt: true },
    { amount: 5000, hasReceipt: true },
  ];
  for (const { amount, hasReceipt } of accepted) {
    test(`${amount} MAD ${hasReceipt ? 'avec' : 'sans'} justificatif est accepté`, async ({ expenses }) => {
      await expenses.submit({ title: 'Limite', amount, hasReceipt });
      await expect(expenses.row('Limite')).toBeVisible();
      await expect(expenses.error).toBeEmpty();
    });
  }

  const refused = [
    { title: '', amount: 100, hasReceipt: false, message: 'Le libellé est obligatoire' },
    { title: 'Hôtel', amount: 0, hasReceipt: false, message: 'Le montant doit être supérieur à 0' },
    { title: 'Hôtel', amount: -10, hasReceipt: false, message: 'Le montant doit être supérieur à 0' },
    { title: 'Hôtel', amount: 500.01, hasReceipt: false, message: 'Un justificatif est obligatoire au-delà de 500 MAD' },
    { title: 'Hôtel', amount: 5000.01, hasReceipt: true, message: 'Le montant maximum est de 5000 MAD' },
  ];
  for (const { message, ...input } of refused) {
    test(`refus : libellé « ${input.title} », ${input.amount} MAD`, async ({ expenses }) => {
      await expenses.submit(input);
      await expect(expenses.error).toHaveText(message);
      await expect(expenses.rows).toHaveCount(0);
    });
  }

  test('un libellé contenant du HTML est affiché comme du texte', async ({ expenses, employeePage }) => {
    const title = '<img src=x onerror="document.title=\'xss\'">';
    await expenses.submit({ title, amount: 10 });
    await expect(expenses.row(title)).toBeVisible();
    await expect(employeePage.locator('tbody img')).toHaveCount(0);
    await expect(employeePage).toHaveTitle('Notes de frais');
  });

  // Regression: a long title used to widen the table and hide the buttons on mobile.
  test('un libellé long ne fait pas déborder la page', async ({ expenses, employeePage }) => {
    const title = 'A'.repeat(120);
    await expenses.submit({ title, amount: 10 });
    await expect(expenses.row(title)).toBeVisible();
    const overflow = await employeePage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBe(0);
  });

  test('une panne du serveur affiche un message clair', async ({ expenses, employeePage }) => {
    await employeePage.route('**/api/expenses', (route) => route.fulfill({ status: 503, body: '' }));
    await expenses.submit({ title: 'Train', amount: 120 });
    await expect(expenses.error).toHaveText('Service indisponible, réessayez plus tard');
  });
});
