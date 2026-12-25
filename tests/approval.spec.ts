import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';
import { ExpensesPage } from '../pages/ExpensesPage';

test.describe('Validation par le manager', () => {
  for (const { action, status } of [
    { action: 'approve', status: 'Approuvée' },
    { action: 'reject', status: 'Refusée' },
  ] as const) {
    test(`l’employé voit sa note « ${status} »`, async ({ expenses, employeePage, managerPage }) => {
      const title = `Mission ${randomUUID()}`;
      await expenses.submit({ title, amount: 300 });
      await expect(expenses.row(title)).toContainText('En attente');

      const manager = new ExpensesPage(managerPage);
      await manager.goto();
      await manager[action](title);
      await expect(manager.row(title)).toContainText(status);
      await expect(manager.row(title).getByRole('button')).toHaveCount(0);

      await employeePage.reload();
      await expect(expenses.row(title)).toContainText(status);
    });
  }

  test('l’employé ne voit aucun bouton de décision', async ({ expenses }) => {
    await expenses.submit({ title: 'Repas', amount: 90 });
    await expect(expenses.row('Repas')).toBeVisible();
    await expect(expenses.row('Repas').getByRole('button')).toHaveCount(0);
  });
});

test.describe('Droits d’accès (API)', () => {
  test('un employé ne peut pas approuver sa propre note', async ({ employeeApi }) => {
    const created = await employeeApi.post('/api/expenses', { data: { title: 'Repas', amount: 90 } });
    const { id } = await created.json();
    const response = await employeeApi.post(`/api/expenses/${id}/approve`);
    expect(response.status()).toBe(403);
    const [expense] = await (await employeeApi.get('/api/expenses')).json();
    expect(expense.status).toBe('En attente');
  });

  test('un employé ne voit pas les notes des autres', async ({ employeeApi, managerPage }) => {
    const title = `Manager ${randomUUID()}`;
    const created = await managerPage.context().request.post('/api/expenses', { data: { title, amount: 50 } });
    expect(created.status()).toBe(201);
    expect(await (await employeeApi.get('/api/expenses')).json()).toEqual([]);
  });

  test('une note déjà traitée ne peut plus changer', async ({ employeeApi, managerPage }) => {
    const { id } = await (await employeeApi.post('/api/expenses', { data: { title: 'Repas', amount: 90 } })).json();
    const managerApi = managerPage.context().request;
    expect((await managerApi.post(`/api/expenses/${id}/approve`)).status()).toBe(200);
    expect((await managerApi.post(`/api/expenses/${id}/reject`)).status()).toBe(409);
  });

  test('sans connexion, l’accès est refusé', async ({ request }) => {
    expect((await request.get('/api/expenses')).status()).toBe(401);
  });
});
