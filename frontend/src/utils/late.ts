import type { StageKey } from './stages';
import { stageByKey } from './stages';

/**
 * A deal is late when its stage is not Won or Lost and its close date is before today.
 * Worked out in the browser only, so a card dropped on Won stops being late at once.
 * Dates are "YYYY-MM-DD", which compare correctly as text.
 */
export function isLate(deal: { stage: StageKey; close_date: string }, today: string): boolean {
  return stageByKey(deal.stage).open && deal.close_date < today;
}
