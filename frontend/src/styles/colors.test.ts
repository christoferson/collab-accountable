import { describe, expect, it } from 'vitest';
import { STAGE_STYLE } from '../utils/stageStyle';

const sources = import.meta.glob<string>(
  ['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}', '!../test/**', '!../**/*.d.ts'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

/** A hex, rgb or hsl color, a solid white surface or a per-mode override. `bg-white/20` on a brand fill is fine. */
const STRAY_COLOR = /#(?:[0-9a-f]{3}){1,2}\b|(?:rgb|hsl)a?\(|\bbg-white(?![/\w-])|\bdark:/i;

describe('colors', () => {
  it('are only defined as tokens, never in a component', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(20);
    const stray = Object.entries(sources).filter(([, code]) => STRAY_COLOR.test(code));

    expect(stray.map(([file]) => file)).toEqual([]);
  });

  it('give the Lost chip its own token, so it can differ by mode', () => {
    expect(STAGE_STYLE.lost).toEqual({ bg: 'bg-lost', text: 'text-white' });
  });
});
