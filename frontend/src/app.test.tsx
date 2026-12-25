import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from './test/mockApi';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  window.history.pushState({}, '', '/');
});

describe('starting the app', () => {
  // The first import compiles the whole app, which takes longer than the usual limit on a busy machine.
  it('draws the screen for the current address inside the page root', { timeout: 30_000 }, async () => {
    mockApi({});
    window.history.pushState({}, '', '/no-such-page');
    document.body.innerHTML = '<div id="root"></div>';

    await act(async () => {
      await import('./main');
    });

    expect(await screen.findByText("That address doesn't exist. Use the sidebar to go back.")).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });
});
