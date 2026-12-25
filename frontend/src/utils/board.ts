import { STAGES, type StageKey } from './stages';

export interface DealLike {
  stage: StageKey;
  value: number;
  probability: number;
}

/**
 * Expected revenue: add up value x probability as whole numbers, divide by 100 and round half up, once, at the end.
 * The backend uses the same rule, and both are tested against shared/expected-revenue-cases.json.
 */
export function expectedRevenue(deals: readonly { value: number; probability: number }[]): number {
  const total = deals.reduce((sum, deal) => sum + deal.value * deal.probability, 0);
  return Math.floor((total + 50) / 100);
}

export interface ColumnTotals {
  stage: StageKey;
  count: number;
  value: number;
  /** Open stages only. Won and Lost columns show count and value. */
  expectedRevenue: number | null;
}

export interface BoardTotals {
  columns: ColumnTotals[];
  /** Value and expected revenue of open deals (New to Negotiation). */
  openValue: number;
  openExpectedRevenue: number;
}

export function boardTotals(deals: readonly DealLike[]): BoardTotals {
  const columns = STAGES.map((stage): ColumnTotals => {
    const inStage = deals.filter((deal) => deal.stage === stage.key);
    return {
      stage: stage.key,
      count: inStage.length,
      value: inStage.reduce((sum, deal) => sum + deal.value, 0),
      expectedRevenue: stage.open ? expectedRevenue(inStage) : null,
    };
  });
  const open = deals.filter((deal) => STAGES.find((stage) => stage.key === deal.stage)?.open);
  return {
    columns,
    openValue: open.reduce((sum, deal) => sum + deal.value, 0),
    openExpectedRevenue: expectedRevenue(open),
  };
}

/** What a move needs to know about a deal. */
export interface MovableDeal {
  id: number;
  stage: StageKey;
  position: number;
  probability: number;
  close_date: string;
}

/** The deals in one stage, top first. */
export function dealsInStage<T extends { stage: StageKey; position: number }>(
  deals: readonly T[],
  stage: StageKey,
): T[] {
  return deals.filter((deal) => deal.stage === stage).sort((a, b) => a.position - b.position);
}

/**
 * The board as it will be once a card is dropped at `index` (0 is the top) in `stage`, worked out in the browser
 * so the card and the totals move at once, before the server replies. It follows the backend's rules:
 * positions are renumbered from 0 in each column with no gaps, and a different stage takes that stage's usual
 * probability and, for Won and Lost, today as the close date.
 *
 * `index` counts the cards in the column other than the one being moved, as the backend does.
 */
export function applyMove<T extends MovableDeal>(
  deals: readonly T[],
  dealId: number,
  stage: StageKey,
  index: number,
  today: string,
): T[] {
  const moving = deals.find((deal) => deal.id === dealId);
  if (!moving) return [...deals];

  const stageChanged = moving.stage !== stage;
  const target = dealsInStage(deals, stage).filter((deal) => deal.id !== dealId);
  const clamped = Math.max(0, Math.min(index, target.length));
  const moved: T = stageChanged
    ? {
        ...moving,
        stage,
        probability: STAGES.find((s) => s.key === stage)!.usualProbability,
        close_date: STAGES.find((s) => s.key === stage)!.open ? moving.close_date : today,
      }
    : moving;
  const newTarget = [...target.slice(0, clamped), moved, ...target.slice(clamped)];

  const renumbered = new Map<number, T>();
  newTarget.forEach((deal, position) => renumbered.set(deal.id, { ...deal, position }));
  if (stageChanged) {
    dealsInStage(deals, moving.stage)
      .filter((deal) => deal.id !== dealId)
      .forEach((deal, position) => renumbered.set(deal.id, { ...deal, position }));
  }

  const order = (stageKey: StageKey) => STAGES.findIndex((s) => s.key === stageKey);
  return deals
    .map((deal) => renumbered.get(deal.id) ?? deal)
    .sort((a, b) => order(a.stage) - order(b.stage) || a.position - b.position);
}
