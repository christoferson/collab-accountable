import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const panel = (page: Page) => page.getByRole('complementary', { name: 'Copilot' });
const card = (page: Page) => panel(page).getByRole('region', { name: 'Change to confirm' });
const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const deal = (page: Page, stage: string) =>
  column(page, stage).getByRole('button', { name: /^Fleet tracking rollout,/ });

async function ask(page: Page, message: string) {
  const box = panel(page).getByRole('textbox', { name: 'Message to the Copilot' });
  await box.fill(message);
  await box.press('Enter');
}

async function openOn(page: Page, path: string) {
  await page.goto(path);
  await page.getByRole('button', { name: 'Copilot', exact: true }).click();
}

test('a question about deals going cold is answered from the records', async ({ page }) => {
  await openOn(page, '/');

  await ask(page, 'Which deals are going cold?');

  await expect(panel(page)).toContainText('Going cold: Project bidding suite.');
  await expect(panel(page)).toContainText('Looked up: deals going cold');
});

test('a move asks first, and once confirmed the Pipeline shows the deal in its new column', async ({ page }) => {
  await openOn(page, '/pipeline');

  await ask(page, 'Move Fleet tracking rollout to Negotiation');

  await expect(card(page)).toContainText('Move deal: Fleet tracking rollout');
  await expect(deal(page, 'Proposal')).toBeVisible();
  await card(page).getByRole('button', { name: 'Confirm' }).click();

  await expect(panel(page)).toContainText('Saved.The deal is in its new stage.');
  await expect(deal(page, 'Negotiation')).toBeVisible();
  await expect(deal(page, 'Proposal')).toHaveCount(0);
});

test('a cancelled change leaves the deal where it was', async ({ page }) => {
  await openOn(page, '/pipeline');
  await ask(page, 'Move Fleet tracking rollout to Negotiation');

  await card(page).getByRole('button', { name: 'Cancel' }).click();

  await expect(panel(page)).toContainText('Cancelled. That change was not made.');
  await page.reload();
  await expect(deal(page, 'Proposal')).toBeVisible();
});

test('a dialog is in front of the open panel', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openOn(page, '/pipeline');
  await column(page, 'New').getByRole('button', { name: /add/i }).click();

  const name = page.getByRole('dialog').getByLabel('Name');
  await expect(name).toBeVisible();
  // An open dialog switches off clicks behind it, so a click would pass through a panel drawn over the field.
  // Switching the panel's clicks back on asks what is really on top at the field's right end.
  const onTop = await name.evaluate((field) => {
    document.querySelector<HTMLElement>('aside[aria-label="Copilot"]')!.style.pointerEvents = 'auto';
    const { right, top, height } = field.getBoundingClientRect();
    return document.elementFromPoint(right - 5, top + height / 2) === field;
  });
  expect(onTop).toBe(true);
});

test.describe('signing out', () => {
  test.use({ signedInAs: null });

  test('clears the conversation', async ({ page }) => {
    const signIn = async () => {
      await page.getByLabel('Email').fill('dana@example.com');
      await page.getByLabel('Password').fill('any password');
      await page.getByRole('button', { name: 'Sign in' }).click();
    };
    await page.goto('/');
    await signIn();
    await page.getByRole('button', { name: 'Copilot', exact: true }).click();
    await ask(page, 'Which deals are going cold?');
    await expect(panel(page)).toContainText('Project bidding suite');

    await page.getByRole('button', { name: 'Account of Dana Lee' }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await signIn();
    await page.getByRole('button', { name: 'Copilot', exact: true }).click();

    await expect(panel(page).getByRole('button', { name: 'Which deals are going cold?' })).toBeVisible();
    await expect(panel(page)).not.toContainText('Project bidding suite');
  });
});

for (const theme of ['light', 'dark']) {
  test(`the open panel fits at 1280 px in ${theme} mode`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.addInitScript((value) => localStorage.setItem('accountable-theme', value), theme);
    await openOn(page, '/pipeline');
    await ask(page, 'Move Fleet tracking rollout to Negotiation');

    for (const part of [panel(page), card(page), card(page).getByRole('button', { name: 'Confirm' })]) {
      await expect(part).toBeInViewport({ ratio: 1 });
    }
    // The button that closes it, and the account menu, stay uncovered.
    await page.getByRole('button', { name: 'Account of Dana Lee' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Copilot', exact: true }).click();
    await expect(panel(page)).toHaveCount(0);
  });
}
