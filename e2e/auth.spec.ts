import { execFileSync } from 'node:child_process';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const signInButton = (page: Page) => page.getByRole('button', { name: 'Sign in' });

async function signIn(page: Page, email: string) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('any password');
  await signInButton(page).click();
}

test.describe('signed out', () => {
  test.use({ signedInAs: null });

  test('a deep address shows sign-in, signing in lands there, a reload stays in, and sign out ends it', async ({
    page,
  }) => {
    await page.goto('/deals/1');
    await expect(signInButton(page)).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main' })).toHaveCount(0);

    await signIn(page, 'dana@example.com');
    const heading = page.getByRole('heading', { level: 1, name: 'Site photo archive' });
    await expect(heading).toBeVisible();
    await expect(page).toHaveURL(/\/deals\/1$/);

    await page.reload();
    await expect(heading).toBeVisible();

    await page.getByRole('button', { name: 'Account of Dana Lee' }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(signInButton(page)).toBeVisible();
    await page.reload();
    await expect(signInButton(page)).toBeVisible();
    await expect(heading).toHaveCount(0);
  });

  test.describe('a stranger', () => {
    test.use({ allowedConsoleErrors: [/422/] });

    test('is told the email or password is wrong', async ({ page }) => {
      await page.goto('/');

      await signIn(page, 'eve@example.com');

      await expect(page.getByRole('alert')).toHaveText('Email or password is wrong.');
    });
  });
});

test('every API route refuses a request without a token', async ({ request }) => {
  // The built app does not serve its API description, so it is printed by the command the API types come from.
  const printed = execFileSync('uv', ['run', 'python', '-m', 'backend.app.openapi'], {
    cwd: path.resolve(import.meta.dirname, '..'),
    encoding: 'utf8',
  });
  const description = JSON.parse(printed);
  const open = ['/api/health', '/api/config', '/api/test/sign-in'];
  const routes = Object.entries(description.paths as Record<string, object>)
    .filter(([path]) => !open.includes(path))
    .flatMap(([path, methods]) => Object.keys(methods).map((method) => [method, path.replace(/\{\w+\}/g, '1')]));
  expect(routes.length).toBeGreaterThan(20);

  for (const [method, path] of routes) {
    const response = await request.fetch(path, { method });
    expect(response.status(), `${method} ${path}`).toBe(401);
  }
});

test.describe('two people', () => {
  test.use({ signedInAs: 'sam@example.com' });

  test('a record added by one and changed by the other shows both', async ({ page, api }) => {
    const deal = await (
      await api.post('/api/deals', {
        data: { name: 'Roof survey', organization_id: 1, stage: 'new', value: 900, close_date: '2026-09-01' },
      })
    ).json();
    await page.goto(`/deals/${deal.id}`);
    const addedBy = page.getByText('Added by', { exact: true }).locator('xpath=following-sibling::dd[1]');
    const changedBy = page.getByText('Last changed by').locator('xpath=following-sibling::dd[1]');
    await expect(addedBy).toHaveText('Dana Lee');
    await expect(changedBy).toHaveText('Dana Lee');

    await page.getByRole('button', { name: 'Edit', exact: true }).click();
    await page.getByLabel('Stage').selectOption('qualified');
    await page.getByRole('button', { name: 'Save changes' }).click();

    await expect(changedBy).toHaveText('sam@example.com');
    await expect(addedBy).toHaveText('Dana Lee');
    await expect(page.getByRole('listitem').filter({ hasText: 'Moved from New to Qualified' })).toContainText(
      'Added by sam@example.com',
    );
  });
});
