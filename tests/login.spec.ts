import { test, expect } from './fixtures';
import { LoginPage } from '../pages/LoginPage';
import { ExpensesPage } from '../pages/ExpensesPage';

test.describe('Connexion', () => {
  test('un employé se connecte puis se déconnecte', async ({ page, employee }) => {
    const login = new LoginPage(page);
    const expenses = new ExpensesPage(page);
    await login.goto();
    await login.login(employee.email, employee.password);
    await expect(expenses.heading).toBeVisible();

    await expenses.logout();
    await expect(login.heading).toBeVisible();
    await page.reload();
    await expect(login.heading).toBeVisible();
  });

  test('un mauvais mot de passe est refusé', async ({ page, employee }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(employee.email, 'incorrect');
    await expect(login.error).toHaveText('E-mail ou mot de passe incorrect');
    await expect(login.heading).toBeVisible();
  });

  test('un compte inconnu reçoit le même message', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login('inconnu@demo.ma', 'incorrect');
    await expect(login.error).toHaveText('E-mail ou mot de passe incorrect');
  });
});
