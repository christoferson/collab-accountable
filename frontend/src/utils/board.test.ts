import { describe, expect, it } from 'vitest';
import cases from '@shared/expected-revenue-cases.json';
import { boardTotals, expectedRevenue, type DealLike } from './board';

describe('expectedRevenue (the same cases as the backend)', () => {
  it.each(cases.cases)('$name', ({ deals, expected }) => {
    const pairs = (deals as [number, number][]).map(([value, probability]) => ({ value, probability }));
    expect(expectedRevenue(pairs)).toBe(expected);
  });
});

describe('boardTotals', () => {
  const deals: DealLike[] = [
    { stage: 'new', value: 10_000, probability: 5 },
    { stage: 'proposal', value: 20_000, probability: 45 },
    { stage: 'proposal', value: 10_000, probability: 50 },
    { stage: 'won', value: 5_000, probability: 100 },
    { stage: 'lost', value: 4_000, probability: 0 },
  ];

  it('gives a count and value for each of the six stages, in order', () => {
    const { columns } = boardTotals(deals);

    expect(columns.map((c) => c.stage)).toEqual(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']);
    expect(columns.map((c) => c.count)).toEqual([1, 0, 2, 0, 1, 1]);
    expect(columns.map((c) => c.value)).toEqual([10_000, 0, 30_000, 0, 5_000, 4_000]);
  });

  it('gives expected revenue for open columns only', () => {
    const { columns } = boardTotals(deals);

    expect(columns.map((c) => c.expectedRevenue)).toEqual([500, 0, 14_000, 0, null, null]);
  });

  it('totals only open deals in the header', () => {
    const totals = boardTotals(deals);

    expect(totals.openValue).toBe(40_000);
    expect(totals.openExpectedRevenue).toBe(14_500);
  });

  it('rounds the board total once, not per column', () => {
    const small: DealLike[] = ['new', 'new', 'qualified', 'qualified'].map((stage) => ({
      stage: stage as DealLike['stage'],
      value: 10,
      probability: stage === 'new' ? 5 : 5,
    }));

    // Four deals of 10 at 5 percent are 2 in all, though each is 0.5 and would round up to 1 on its own.
    expect(boardTotals(small).openExpectedRevenue).toBe(2);
  });

  it('is all zeros for an empty board', () => {
    const totals = boardTotals([]);

    expect(totals.openValue).toBe(0);
    expect(totals.openExpectedRevenue).toBe(0);
    expect(totals.columns.every((c) => c.count === 0 && c.value === 0)).toBe(true);
  });
});
