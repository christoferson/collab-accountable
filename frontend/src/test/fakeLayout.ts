import { vi } from 'vitest';

/**
 * jsdom lays nothing out: every box is 0 by 0. Dragging and charts both measure the screen, so these stand in for
 * the browser's layout engine.
 */

const COLUMN_WIDTH = 200;
const CARD_STEP = 110;

const box = (x: number, y: number, width: number, height: number) => new DOMRect(x, y, width, height);
const columns = () => [...document.querySelectorAll('[data-column]')];
const columnLeft = (column: Element) => columns().indexOf(column) * COLUMN_WIDTH;

function boardBox(element: Element): DOMRect {
  if (element.matches('[data-column]'))
    return box(columnLeft(element), 0, 180, Math.max(96, element.children.length * CARD_STEP));

  const card = element.closest('[data-column] > *');
  if (card?.parentElement) {
    const place = [...card.parentElement.children].indexOf(card);
    return box(columnLeft(card.parentElement), place * CARD_STEP, 180, 100);
  }

  // The card held under the pointer is drawn in a fixed box placed where the drag began.
  const held = element.parentElement;
  if (held?.style.position === 'fixed') return box(parseFloat(held.style.left), parseFloat(held.style.top), 180, 100);

  return box(0, 0, 0, 0);
}

/** jsdom has no PointerEvent, so a fired pointer event would lose the position and button the drag library reads. */
class FakePointerEvent extends MouseEvent {
  readonly isPrimary: boolean;

  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.isPrimary = init.isPrimary ?? false;
  }
}

/** Puts the board's columns side by side, with their cards stacked from the top. Undo with vi.restoreAllMocks and vi.unstubAllGlobals. */
export function fakeBoardLayout() {
  vi.stubGlobal('PointerEvent', FakePointerEvent);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return boardBox(this);
  });
  // jsdom has no scrolling, and the keyboard drag scrolls the held card into view.
  Element.prototype.scrollIntoView = () => {};
}

/** Where the middle of the card in a given column and place is, for pointer drags. */
export const pointAt = (column: number, place: number) => ({
  clientX: column * COLUMN_WIDTH + 90,
  clientY: place * CARD_STEP + 50,
});

/** Gives every chart a fixed size, so it draws its axes, bars and tooltip. Undo with vi.unstubAllGlobals. */
export function fakeChartSize(width = 600, height = 300) {
  // Without ResizeObserver the charts keep a size of nothing, so a silent one is enough to make them measure.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(width);
  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockReturnValue(height);
  // Charts measure their labels in a span, and drop any tick whose label would overlap the next.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.tagName === 'SPAN' ? box(0, 0, 30, 12) : box(0, 0, width, height);
  });
}
