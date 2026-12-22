import type { Locator, Page } from '@playwright/test';

/** A point on the page to drop at. */
export interface Point {
  x: number;
  y: number;
}

async function centerOf(locator: Locator): Promise<Point> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Nothing to drag: the element is not on the page');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** The point in the upper part of an element, to drop above it. */
export async function topOf(locator: Locator): Promise<Point> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element is not on the page');
  return { x: box.x + box.width / 2, y: box.y + 8 };
}

/** The point just above an element. The card being dragged is held by its middle, so this puts its top edge above the element's top. */
export async function aboveTop(locator: Locator): Promise<Point> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element is not on the page');
  return { x: box.x + box.width / 2, y: box.y - 12 };
}

/** The point in the lower part of an element, to drop below it. */
export async function bottomOf(locator: Locator): Promise<Point> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('The element is not on the page');
  return { x: box.x + box.width / 2, y: box.y + box.height - 8 };
}

/**
 * Drags with real mouse movements in small steps, which is what the drag library needs to see.
 * Waits for each movement to be drawn, never for a fixed time.
 */
export async function dragTo(page: Page, card: Locator, target: Point | Locator): Promise<void> {
  const start = await centerOf(card);
  const end = 'x' in target ? target : await centerOf(target);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(start.x + 12, start.y + 12, { steps: 6 });
  await page.mouse.move(end.x, end.y, { steps: 30 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.mouse.up();
}
