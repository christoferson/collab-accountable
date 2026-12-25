import { describe, expect, it } from 'vitest';
import cases from '@shared/expected-revenue-cases.json';
import { applyMove, boardTotals, dealsInStage, expectedRevenue, type DealLike } from './board';
import type { StageKey } from './stages';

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

describe('applyMove', () => {
  const make = (id: number, stage: StageKey, position: number, extra = {}) => ({
    id,
    stage,
    position,
    probability: 5,
    close_date: '2026-09-01',
    ...extra,
  });
  const today = '2026-06-15';
  const board = [
    make(1, 'new', 0),
    make(2, 'new', 1),
    make(3, 'new', 2),
    make(4, 'proposal', 0, { probability: 60 }),
    make(5, 'proposal', 1, { probability: 45 }),
    make(6, 'won', 0, { probability: 100, close_date: '2026-05-01' }),
  ];
  const column = (deals: ReturnType<typeof applyMove<(typeof board)[number]>>, stage: StageKey) =>
    dealsInStage(deals, stage).map((d) => [d.id, d.position]);

  it('moves a card down within its column and renumbers with no gaps', () => {
    expect(column(applyMove(board, 1, 'new', 2, today), 'new')).toEqual([
      [2, 0],
      [3, 1],
      [1, 2],
    ]);
  });

  it('moves a card up within its column', () => {
    expect(column(applyMove(board, 3, 'new', 0, today), 'new')).toEqual([
      [3, 0],
      [1, 1],
      [2, 2],
    ]);
  });

  it('does not touch probability or close date for a move within a column', () => {
    const moved = applyMove(board, 4, 'proposal', 1, today).find((d) => d.id === 4)!;

    expect(moved.probability).toBe(60);
    expect(moved.close_date).toBe('2026-09-01');
  });

  it('moves a card to another column at any place, closing the gap behind it', () => {
    const next = applyMove(board, 2, 'proposal', 1, today);

    expect(column(next, 'proposal')).toEqual([
      [4, 0],
      [2, 1],
      [5, 2],
    ]);
    expect(column(next, 'new')).toEqual([
      [1, 0],
      [3, 1],
    ]);
  });

  it("takes the new stage's usual probability and keeps the close date for an open stage", () => {
    const moved = applyMove(board, 1, 'proposal', 0, today).find((d) => d.id === 1)!;

    expect(moved.probability).toBe(45);
    expect(moved.close_date).toBe('2026-09-01');
  });

  it('sets the close date to today and the probability for Won and for Lost', () => {
    const won = applyMove(board, 1, 'won', 0, today).find((d) => d.id === 1)!;
    const lost = applyMove(board, 1, 'lost', 0, today).find((d) => d.id === 1)!;

    expect([won.stage, won.probability, won.close_date]).toEqual(['won', 100, today]);
    expect([lost.stage, lost.probability, lost.close_date]).toEqual(['lost', 0, today]);
  });

  it('can drop into an empty column', () => {
    expect(column(applyMove(board, 1, 'lost', 0, today), 'lost')).toEqual([[1, 0]]);
  });

  it('can drop at the top, the middle and the bottom of a column', () => {
    expect(column(applyMove(board, 1, 'proposal', 0, today), 'proposal').map(([id]) => id)).toEqual([1, 4, 5]);
    expect(column(applyMove(board, 1, 'proposal', 1, today), 'proposal').map(([id]) => id)).toEqual([4, 1, 5]);
    expect(column(applyMove(board, 1, 'proposal', 2, today), 'proposal').map(([id]) => id)).toEqual([4, 5, 1]);
  });

  it('keeps an out-of-range index inside the column', () => {
    expect(column(applyMove(board, 1, 'proposal', 99, today), 'proposal').map(([id]) => id)).toEqual([4, 5, 1]);
    expect(column(applyMove(board, 1, 'proposal', -3, today), 'proposal').map(([id]) => id)).toEqual([1, 4, 5]);
  });

  it('leaves the original list alone, and an unknown id changes nothing', () => {
    const before = JSON.stringify(board);

    applyMove(board, 1, 'won', 0, today);

    expect(JSON.stringify(board)).toBe(before);
    expect(applyMove(board, 99, 'won', 0, today)).toEqual(board);
  });

  it('returns the deals in stage order, then position, like the server', () => {
    const next = applyMove(board, 1, 'lost', 0, today);

    expect(next.map((d) => d.stage)).toEqual(['new', 'new', 'proposal', 'proposal', 'won', 'lost']);
  });

  it('moves the totals as the card moves', () => {
    const open = [make(1, 'new', 0, { value: 10_000 }), make(2, 'negotiation', 0, { value: 20_000, probability: 70 })];

    const after = applyMove(open, 1, 'won', 0, today);

    expect(boardTotals(after as unknown as DealLike[]).openValue).toBe(20_000);
    expect(boardTotals(after as unknown as DealLike[]).columns.find((c) => c.stage === 'won')?.value).toBe(10_000);
  });
});
