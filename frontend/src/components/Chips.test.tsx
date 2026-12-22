import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LateChip, StageChip, StatusChip } from './Chips';
import { Money } from './Money';
import { EmptyState, ErrorState, LoadingState } from './States';
import { STAGES } from '../utils/stages';

describe('chips', () => {
  it('shows each stage by name', () => {
    for (const stage of STAGES) {
      const { unmount } = render(<StageChip stage={stage.key} />);
      expect(screen.getByText(stage.name)).toBeInTheDocument();
      unmount();
    }
  });

  it('gives a stage one color, with text that reads on it', () => {
    render(<StageChip stage="qualified" />);
    expect(screen.getByText('Qualified')).toHaveClass('bg-cerulean', 'text-white');
  });

  it('shows contact statuses', () => {
    render(<StatusChip status="customer" />);
    expect(screen.getByText('Customer')).toHaveClass('bg-sea-green');
  });

  it('shows the Late label in Raspberry with white text', () => {
    render(<LateChip />);
    expect(screen.getByText('Late')).toHaveClass('bg-raspberry', 'text-white');
  });
});

describe('Money', () => {
  it('shows money with its currency in the number font', () => {
    render(<Money amount={48000} />);
    expect(screen.getByText('$48,000 USD')).toHaveClass('font-mono');
  });
});

describe('states', () => {
  it('has a loading state', () => {
    render(<LoadingState label="Loading deals" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading deals');
  });

  it('has an empty state that says what to do', () => {
    render(<EmptyState message="No contacts yet. Add the first one." />);
    expect(screen.getByText('No contacts yet. Add the first one.')).toBeInTheDocument();
  });

  it('has an error state with a way to try again', () => {
    let tries = 0;
    render(<ErrorState message="Could not load the deals." onRetry={() => (tries += 1)} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the deals.');
    screen.getByRole('button', { name: 'Try again' }).click();
    expect(tries).toBe(1);
  });
});
