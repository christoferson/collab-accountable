import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(path.resolve(import.meta.dirname, 'tokens.css'), 'utf8');

/** The hex tokens declared in the blocks that start with `selector`. */
function tokens(selector: string): Record<string, string> {
  const block = css.slice(css.indexOf(selector)).split(/^\}/m)[0];
  return Object.fromEntries([...block.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

const dark = { ...tokens('@theme static {'), ...tokens(":root[data-theme='dark'] {") };

/** Relative luminance, as WCAG defines it. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

const TEXT = ['ink', 'ink-2', 'link', 'danger-text', 'green-text', 'marigold-text'];
const SURFACES = ['page', 'panel', 'column', 'hover'];
const WHITE = '#ffffff';

// White on the Cerulean and Raspberry fills is left out: the product owner keeps those brand colors.
const PAIRS: [string, string, string, string][] = [
  ...TEXT.flatMap((text) =>
    SURFACES.map((surface): [string, string, string, string] => [text, surface, dark[text], dark[surface]]),
  ),
  ...['sea-green', 'marigold', 'coral', 'sea-mist'].map((fill): [string, string, string, string] => [
    'midnight',
    fill,
    dark.midnight,
    dark[fill],
  ]),
  ['white', 'lost', WHITE, dark.lost],
  ['white', 'tooltip', WHITE, dark.tooltip],
];

describe('dark mode contrast', () => {
  it.each(PAIRS)('%s text on %s is at least 4.5 to 1', (_text, _surface, foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
