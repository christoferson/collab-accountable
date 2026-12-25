import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const row = (page: Page, text: string) => page.getByRole('row').filter({ hasText: text });

test.describe('organizations', () => {
  test('add, search, sort, edit and delete, and every change survives a refresh', async ({ page }) => {
    await page.goto('/organizations');
    await expect(page.getByRole('row')).toHaveCount(9); // header and 8 organizations

    // Adding checks the form first, then saves.
    await page.getByRole('button', { name: 'New organization' }).click();
    await page.getByRole('button', { name: 'Add organization' }).click();
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await page.getByLabel('Name').fill('Zephyr Studios');
    await page.getByLabel('Industry').fill('Design');
    await page.getByRole('button', { name: 'Add organization' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(row(page, 'Zephyr Studios')).toBeVisible();

    // Search filters as you type, across columns.
    await page.getByRole('searchbox', { name: 'Search organizations' }).fill('design');
    await expect(page.getByRole('row')).toHaveCount(2);
    await page.getByRole('searchbox', { name: 'Search organizations' }).fill('');

    // Sorting.
    const nameHeading = page.getByRole('columnheader', { name: /Name/ });
    await nameHeading.getByRole('button').click();
    await expect(page.getByRole('row').nth(1)).toContainText('Bluebird Health');
    await nameHeading.getByRole('button').click();
    await expect(page.getByRole('row').nth(1)).toContainText('Zephyr Studios');

    // Edit.
    await page.getByRole('button', { name: 'Edit Zephyr Studios' }).click();
    await expect(page.getByLabel('Name')).toHaveValue('Zephyr Studios');
    await page.getByLabel('Name').fill('Zephyr Works');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(row(page, 'Zephyr Works')).toBeVisible();

    await page.reload();
    await expect(row(page, 'Zephyr Works')).toBeVisible();
    await expect(row(page, 'Zephyr Studios')).toHaveCount(0);

    // Delete asks first.
    await page.getByRole('button', { name: 'Delete Zephyr Works' }).click();
    await expect(page.getByText('Nothing else will be deleted.')).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(row(page, 'Zephyr Works')).toBeVisible();
    await page.getByRole('button', { name: 'Delete Zephyr Works' }).click();
    await page.getByRole('button', { name: 'Delete organization' }).click();
    await expect(row(page, 'Zephyr Works')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('row')).toHaveCount(9);
  });

  test('the delete confirmation counts what else goes, and the delete does it', async ({ page }) => {
    const impact = await (await page.request.get('/api/organizations/1/delete-impact')).json();
    await page.goto('/organizations');
    await page.getByRole('button', { name: 'Delete Northwind Logistics' }).click();

    await expect(
      page.getByText(
        `This also deletes ${impact.contacts} contacts, ${impact.deals} deals and ${impact.activities} activities.`,
      ),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Delete organization' }).click();
    await expect(row(page, 'Northwind Logistics')).toHaveCount(0);

    const contacts = await (await page.request.get('/api/contacts')).json();
    const deals = await (await page.request.get('/api/deals')).json();
    expect(contacts).toHaveLength(20 - impact.contacts);
    expect(deals).toHaveLength(31 - impact.deals);
  });

  test('the organization page lists its contacts and deals, and each link opens its own page', async ({ page }) => {
    await page.goto('/organizations');
    await page.getByRole('link', { name: 'Northwind Logistics' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Northwind Logistics' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Dana Whitfield' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fleet tracking rollout' })).toBeVisible();

    await page.getByRole('link', { name: 'Dana Whitfield' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Dana Whitfield' })).toBeVisible();
    await page.getByRole('link', { name: 'Northwind Logistics' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Northwind Logistics' })).toBeVisible();
  });

  test('deleting from the organization page returns to the list', async ({ page }) => {
    await page.goto('/organizations/6');
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await page.getByRole('button', { name: 'Delete organization' }).click();

    await expect(page).toHaveURL(/\/organizations$/);
    await expect(row(page, 'Ridgeline Construction')).toHaveCount(0);
  });
});

test.describe('contacts', () => {
  test('the status filter works with search', async ({ page }) => {
    await page.goto('/contacts');
    await expect(page.getByRole('row')).toHaveCount(21);

    const filter = page.getByRole('group', { name: 'Filter by status' });
    await filter.getByRole('button', { name: 'Lead' }).click();
    await expect(page.getByRole('row')).toHaveCount(7);
    await filter.getByRole('button', { name: 'Qualified' }).click();
    await expect(page.getByRole('row')).toHaveCount(8);
    await filter.getByRole('button', { name: 'Customer' }).click();
    await expect(page.getByRole('row')).toHaveCount(8);

    await page.getByRole('searchbox', { name: 'Search contacts' }).fill('northwind');
    await expect(page.getByRole('row')).toHaveCount(2); // header and Dana Whitfield, the one Northwind customer
    await filter.getByRole('button', { name: 'All' }).click();
    await expect(page.getByRole('row')).toHaveCount(4); // all three Northwind contacts
  });

  test('add, edit and delete a contact', async ({ page }) => {
    await page.goto('/contacts');
    await page.getByRole('button', { name: 'New contact' }).click();
    await page.getByLabel('Name').fill('Quinn Archer');
    await page.getByRole('button', { name: 'Add contact' }).click();
    await expect(page.getByText('Choose an organization.')).toBeVisible();
    await page.getByLabel('Organization').selectOption({ label: 'Bluebird Health' });
    await page.getByLabel('Email').fill('not-an-email');
    await page.getByRole('button', { name: 'Add contact' }).click();
    await expect(page.getByText('Enter an email address such as name@example.com.')).toBeVisible();
    await page.getByLabel('Email').fill('quinn@bluebirdhealth.example.com');
    await page.getByRole('button', { name: 'Add contact' }).click();
    await expect(row(page, 'Quinn Archer')).toContainText('Bluebird Health');

    await page.getByRole('button', { name: 'Edit Quinn Archer' }).click();
    await page.getByLabel('Status', { exact: true }).selectOption('customer');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(row(page, 'Quinn Archer')).toContainText('Customer');

    await page.reload();
    await expect(row(page, 'Quinn Archer')).toContainText('Customer');

    await page.getByRole('button', { name: 'Delete Quinn Archer' }).click();
    await page.getByRole('button', { name: 'Delete contact' }).click();
    await expect(row(page, 'Quinn Archer')).toHaveCount(0);
  });

  test('deleting a contact keeps their deals, with no main contact, and says so first', async ({ page }) => {
    const impact = await (await page.request.get('/api/contacts/1/delete-impact')).json();
    expect(impact.deals_cleared).toBeGreaterThan(0);

    await page.goto('/contacts');
    await page.getByRole('button', { name: 'Delete Dana Whitfield' }).click();
    await expect(page.getByText(/will stay, with no main contact/)).toBeVisible();
    await page.getByRole('button', { name: 'Delete contact' }).click();
    await expect(row(page, 'Dana Whitfield')).toHaveCount(0);

    const deals = await (await page.request.get('/api/deals')).json();
    expect(deals).toHaveLength(31);
    expect(
      deals.filter((deal: { contact_id: number | null }) => deal.contact_id === null).length,
    ).toBeGreaterThanOrEqual(impact.deals_cleared);
  });
});

test.describe('deals', () => {
  test('shows stage, probability and Late on open deals past their close date', async ({ page }) => {
    await page.goto('/deals');
    await expect(page.getByRole('row')).toHaveCount(32);
    await expect(page.getByText('Late', { exact: true })).toHaveCount(3);

    const late = row(page, 'Invoice automation');
    await expect(late).toContainText('Late');
    await expect(late).toContainText('Qualified');
    await expect(late).toContainText('20%');
    await expect(row(page, 'Dispatch dashboard')).not.toContainText('Late'); // Won
  });

  test('add a deal: the contact choice follows the organization and the probability follows the stage', async ({
    page,
  }) => {
    await page.goto('/deals');
    await page.getByRole('button', { name: 'New deal' }).click();
    await expect(page.getByLabel('Probability (%)')).toHaveValue('5');

    await page.getByRole('button', { name: 'Add deal' }).click();
    await expect(page.getByText('Enter a name.')).toBeVisible();
    await expect(page.getByText('Choose an organization.')).toBeVisible();
    await expect(page.getByText('Enter an amount in US dollars.')).toBeVisible();

    await page.getByLabel('Name').fill('Harbour expansion');
    await page.getByLabel('Organization').selectOption({ label: 'Northwind Logistics' });
    const contacts = await page.getByLabel('Main contact').locator('option').allTextContents();
    expect(contacts).toEqual(['No main contact', 'Dana Whitfield', 'Marcus Odell', 'Priya Raman']);
    await page.getByLabel('Main contact').selectOption({ label: 'Marcus Odell' });
    await page.getByLabel('Stage').selectOption('negotiation');
    await expect(page.getByLabel('Probability (%)')).toHaveValue('70');
    await page.getByLabel('Value (US dollars)').fill('12500');
    await page.getByRole('button', { name: 'Add deal' }).click();

    const created = row(page, 'Harbour expansion');
    await expect(created).toContainText('Negotiation');
    await expect(created).toContainText('70%');
    await expect(created).toContainText('$12,500 USD');
    await expect(created).toContainText('Marcus Odell');
    await page.reload();
    await expect(row(page, 'Harbour expansion')).toBeVisible();
  });

  test('edit a deal, including its stage, and delete it', async ({ page }) => {
    await page.goto('/deals');
    await page.getByRole('button', { name: 'Edit Case tracking set-up' }).click();
    await expect(page.getByLabel('Stage')).toHaveValue('new');
    await page.getByLabel('Stage').selectOption('proposal');
    await expect(page.getByLabel('Probability (%)')).toHaveValue('45');
    await page.getByRole('button', { name: 'Save changes' }).click();

    const edited = row(page, 'Case tracking set-up');
    await expect(edited).toContainText('Proposal');
    await expect(edited).toContainText('45%');

    await page.getByRole('button', { name: 'Delete Case tracking set-up' }).click();
    await expect(page.getByText(/This also deletes \d+ activit/)).toBeVisible();
    await page.getByRole('button', { name: 'Delete deal' }).click();
    await expect(row(page, 'Case tracking set-up')).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('row')).toHaveCount(31);
  });

  test('the deal page shows details and links to its organization and main contact', async ({ page }) => {
    await page.goto('/deals');
    await page.getByRole('link', { name: 'Fleet tracking rollout' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Fleet tracking rollout' })).toBeVisible();
    await expect(page.getByText('Proposal', { exact: true })).toBeVisible();
    await expect(page.getByText('$48,000 USD')).toBeVisible();
    await page.getByRole('link', { name: 'Marcus Odell' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Marcus Odell' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fleet tracking rollout' }).first()).toBeVisible();
  });
});
