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
