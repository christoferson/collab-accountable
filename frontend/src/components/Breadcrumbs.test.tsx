import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs } from './Breadcrumbs';

describe('Breadcrumbs', () => {
  it('links back to the list and marks the current page', () => {
    render(
      <MemoryRouter>
        <Breadcrumbs crumbs={[{ label: 'Deals', to: '/deals' }, { label: 'Fleet tracking rollout' }]} />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(nav).toHaveTextContent('Deals');
    expect(screen.getByRole('link', { name: 'Deals' })).toHaveAttribute('href', '/deals');
    expect(screen.getByText('Fleet tracking rollout')).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByRole('link', { name: 'Fleet tracking rollout' })).not.toBeInTheDocument();
  });
});
