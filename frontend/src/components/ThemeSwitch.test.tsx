import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { THEME_KEY } from '../utils/theme';
import { ThemeSwitch } from './ThemeSwitch';

afterEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

const darkSwitch = () => screen.getByRole('switch', { name: 'Dark mode' });

describe('the dark mode switch', () => {
  it('starts off and turns on and off with a click', async () => {
    render(<ThemeSwitch />);
    expect(darkSwitch()).not.toBeChecked();

    await userEvent.click(darkSwitch());
    expect(darkSwitch()).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');

    await userEvent.click(darkSwitch());
    expect(darkSwitch()).not.toBeChecked();
    expect(window.localStorage.getItem(THEME_KEY)).toBe('light');
  });

  it.each(['{Enter}', ' '])('works from the keyboard with "%s"', async (key) => {
    render(<ThemeSwitch />);

    await userEvent.tab();
    await userEvent.keyboard(key);

    expect(darkSwitch()).toBeChecked();
  });

  it('starts on when dark is saved', () => {
    window.localStorage.setItem(THEME_KEY, 'dark');

    render(<ThemeSwitch />);

    expect(darkSwitch()).toBeChecked();
  });
});
