import { afterEach, describe, expect, it, vi } from 'vitest';
import { followDevice, readTheme, saveTheme, THEME_KEY } from './theme';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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

/** A device whose light or dark setting the test can change. */
function fakeDevice(dark: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: dark,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', () => query);
  return (next: boolean) => {
    query.matches = next;
    listeners.forEach((listener) => listener());
  };
}

describe('the System theme', () => {
  it.each([
    [true, 'dark'],
    [false, undefined],
  ])('takes the device setting (dark: %s)', (dark, applied) => {
    fakeDevice(dark);

    saveTheme('system');

    expect(document.documentElement.dataset.theme).toBe(applied);
    expect(readTheme()).toBe('system');
  });

  it('changes with the device while the app is open', () => {
    const setDevice = fakeDevice(false);
    const stop = followDevice();
    saveTheme('system');

    setDevice(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
    setDevice(false);
    expect(document.documentElement.dataset.theme).toBeUndefined();
    stop();
  });

  it('leaves a chosen Light or Dark alone when the device changes', () => {
    const setDevice = fakeDevice(false);
    const stop = followDevice();
    saveTheme('light');

    setDevice(true);

    expect(document.documentElement.dataset.theme).toBeUndefined();
    stop();
  });
});
