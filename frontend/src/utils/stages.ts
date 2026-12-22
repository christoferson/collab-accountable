import stagesFile from '@shared/stages.json';

export type StageKey = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';

export interface Stage {
  key: StageKey;
  name: string;
  order: number;
  usualProbability: number;
  open: boolean;
}

// The same file the backend reads, so the two sides always agree.
export const STAGES: Stage[] = [...(stagesFile.stages as Stage[])].sort((a, b) => a.order - b.order);

export function stageByKey(key: StageKey): Stage {
  const stage = STAGES.find((s) => s.key === key);
  if (!stage) throw new Error(`Unknown stage: ${key}`);
  return stage;
}
