import { afterEach, describe, expect, it, vi } from 'vitest';
import { readTheme, saveTheme, THEME_KEY } from './theme';

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

describe('the theme', () => {
  it.each([null, 'purple'])('is light when %s is saved', (saved) => {
    if (saved) window.localStorage.setItem(THEME_KEY, saved);

    expect(readTheme()).toBe('light');
  });

  it('applies and remembers dark', () => {
    saveTheme('dark');

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(readTheme()).toBe('dark');
  });

  it('clears dark when light is saved', () => {
    saveTheme('dark');
    saveTheme('light');

    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(readTheme()).toBe('light');
  });

  it('is light, and still applies a choice, when storage is blocked', () => {
    const blocked = () => {
      throw new Error('blocked');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);

    expect(readTheme()).toBe('light');
    saveTheme('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
