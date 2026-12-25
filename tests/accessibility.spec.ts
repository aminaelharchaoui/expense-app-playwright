import AxeBuilder from '@axe-core/playwright';
import { test, expect } from './fixtures';
import { LoginPage } from '../pages/LoginPage';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

test('la page de connexion n’a pas d’erreur WCAG A/AA détectable', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await expect(login.heading).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(TAGS).analyze()).violations).toEqual([]);
});

test('la liste des notes n’a pas d’erreur WCAG A/AA détectable', async ({ expenses, employeePage }) => {
  await expenses.submit({ title: 'Taxi', amount: 50 });
  await expect(expenses.row('Taxi')).toBeVisible();
  expect((await new AxeBuilder({ page: employeePage }).withTags(TAGS).analyze()).violations).toEqual([]);
});
