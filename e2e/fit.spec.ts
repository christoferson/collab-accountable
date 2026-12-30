import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

// The narrowest window the spec designs for.
test.use({ viewport: { width: 1280, height: 800 } });

for (const list of ['Organizations', 'Contacts', 'Deals']) {
  test(`${list}: a row's edit and delete buttons are on screen at 1280 px`, async ({ page }) => {
    await page.goto(`/${list.toLowerCase()}`);
    const row = page.getByRole('row').nth(1);

    await expect(row.getByRole('button', { name: /^Edit / })).toBeInViewport({ ratio: 1 });
    await expect(row.getByRole('button', { name: /^Delete / })).toBeInViewport({ ratio: 1 });
  });
}

test('each money figure on the dashboard tiles stays on one line at 1280 px', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  for (const label of ['Open pipeline', 'Expected revenue', 'Won this month']) {
    const lines = await page.getByTestId(`tile-${label}`).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      // One box per piece of text on each line; pieces on the same line overlap vertically.
      const boxes = [...range.getClientRects()];
      const top = Math.min(...boxes.map((box) => box.bottom));
      return boxes.some((box) => box.top >= top) ? 2 : 1;
    });
    expect(lines, label).toBe(1);
  }
});

test("the dashboard shows today's date the way the rest of the app writes dates", async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('main').getByText('15 Jun 2026', { exact: true })).toBeVisible();
});

/** How strongly an element's outline stands out from the panel behind it, from 1 (not at all) to 21. */
function outlineContrast(checkbox: Locator): Promise<number> {
  return checkbox.evaluate((element) => {
    const luminance = (color: string) => {
      const [r, g, b] = color
        .match(/\d+/g)!
        .slice(0, 3)
        .map((part) => Number(part) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const style = getComputedStyle(element);
    let behind: Element | null = element.parentElement;
    while (behind && getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement;
    const panel = luminance(getComputedStyle(behind!).backgroundColor);
    // Without a border, the fill is all there is to see.
    const edge = luminance(parseFloat(style.borderTopWidth) > 0 ? style.borderTopColor : style.backgroundColor);
    return (Math.max(panel, edge) + 0.05) / (Math.min(panel, edge) + 0.05);
  });
}

const followUp = (page: Page) => page.getByRole('checkbox', { name: /^Mark done:/ }).first();

for (const mode of ['light', 'dark'] as const) {
  test(`the follow-up "mark done" circle is easy to see in ${mode} mode`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('accountable-theme', value), mode);
    await page.goto('/');
    await expect(followUp(page)).toBeVisible();
    if (mode === 'dark') await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    // 3 to 1 is the usual minimum for the edge of a control.
    expect(await outlineContrast(followUp(page))).toBeGreaterThanOrEqual(3);
  });
}
