import { QueryClientProvider, useMutation, useQuery } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createQueryClient } from './queryClient';

describe('query client', () => {
  it('refetches every query after any change finishes', async () => {
    const fetchDeals = vi.fn().mockResolvedValue('deals');
    const fetchDashboard = vi.fn().mockResolvedValue('dashboard');

    function Screen() {
      useQuery({ queryKey: ['deals'], queryFn: fetchDeals });
      useQuery({ queryKey: ['dashboard'], queryFn: fetchDashboard });
      const move = useMutation({ mutationFn: async () => 'moved' });
      return <button onClick={() => move.mutate()}>Move</button>;
    }

    render(
      <QueryClientProvider client={createQueryClient()}>
        <Screen />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(fetchDashboard).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole('button', { name: 'Move' }));

    await waitFor(() => expect(fetchDeals).toHaveBeenCalledTimes(2));
    expect(fetchDashboard).toHaveBeenCalledTimes(2);
  });

  it('refetches after a change that failed too, so the screen shows what the server really holds', async () => {
    const fetchDeals = vi.fn().mockResolvedValue('deals');

    function Screen() {
      useQuery({ queryKey: ['deals'], queryFn: fetchDeals });
      const move = useMutation({ mutationFn: async () => Promise.reject(new Error('refused')) });
      return <button onClick={() => move.mutate()}>Move</button>;
    }

    render(
      <QueryClientProvider client={createQueryClient()}>
        <Screen />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(fetchDeals).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole('button', { name: 'Move' }));

    await waitFor(() => expect(fetchDeals).toHaveBeenCalledTimes(2));
  });
});
