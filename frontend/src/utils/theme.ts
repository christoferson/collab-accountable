export type Theme = 'light' | 'dark' | 'system';

/** index.html reads the same key before the first paint. */
export const THEME_KEY = 'accountable-theme';

export function readTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return saved === 'dark' || saved === 'system' ? saved : 'light';
  } catch {
    return 'light';
  }
}

/** The device's "prefers dark" setting. Missing only where there is no screen, as in the unit tests. */
function darkDevice(): MediaQueryList | undefined {
  return window.matchMedia?.('(prefers-color-scheme: dark)');
}

export function applyTheme(theme: Theme): void {
  const dark = theme === 'dark' || (theme === 'system' && darkDevice()?.matches);
  if (dark) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
}

export function saveTheme(theme: Theme): void {
  applyTheme(theme);
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage is blocked, so the choice lasts until the page is reloaded.
  }
}

/** While System is chosen, changes with the device. Returns a function that stops doing so. */
export function followDevice(): () => void {
  const device = darkDevice();
  const update = () => {
    if (readTheme() === 'system') applyTheme('system');
  };
  device?.addEventListener('change', update);
  return () => device?.removeEventListener('change', update);
}
