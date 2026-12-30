import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from './test/mockApi';
// Compiled with the test file, so that the test's time is for starting the app and not for compiling it.
import './api/queryClient';
import './routes';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  window.history.pushState({}, '', '/');
});

describe('starting the app', () => {
  it('draws the screen for the current address inside the page root', async () => {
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
