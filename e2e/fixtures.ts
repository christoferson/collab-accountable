import { expect, test as base } from '@playwright/test';

// Every test fails if the browser console shows an error.
export const test = base.extend({
  page: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));
    await use(page);
    expect(errors, 'browser console errors').toEqual([]);
  },
});

export { expect };
