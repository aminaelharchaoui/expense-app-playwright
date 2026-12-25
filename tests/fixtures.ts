import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { ExpensesPage } from '../pages/ExpensesPage';

export interface Account {
  email: string;
  password: string;
}

// Demo account of the local application, not a real credential.
export const MANAGER: Account = { email: 'manager@demo.ma', password: 'demo-manager' };

interface Fixtures {
  employee: Account;
  employeePage: Page;
  employeeApi: APIRequestContext;
  managerPage: Page;
  expenses: ExpensesPage;
}

/** Each test gets its own employee, so tests can run in parallel without sharing data. */
export const test = base.extend<Fixtures>({
  employee: async ({ request }, use) => {
    const account = { email: `qa-${randomUUID()}@demo.ma`, password: 'demo-employee' };
    const response = await request.post('/api/register', { data: account });
    expect(response.status()).toBe(201);
    await use(account);
  },
  // Sign in through the API: faster than the form, which has its own tests.
  employeePage: async ({ browser, employee }, use) => {
    const context = await browser.newContext();
    expect((await context.request.post('/api/login', { data: employee })).ok()).toBe(true);
    await use(await context.newPage());
    await context.close();
  },
  employeeApi: async ({ employeePage }, use) => {
    await use(employeePage.context().request);
  },
  managerPage: async ({ browser }, use) => {
    const context = await browser.newContext();
    expect((await context.request.post('/api/login', { data: MANAGER })).ok()).toBe(true);
    await use(await context.newPage());
    await context.close();
  },
  expenses: async ({ employeePage }, use) => {
    const page = new ExpensesPage(employeePage);
    await page.goto();
    await expect(page.heading).toBeVisible();
    await use(page);
  },
});

export { expect };
