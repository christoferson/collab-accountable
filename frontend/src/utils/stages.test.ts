import { describe, expect, it } from 'vitest';
import { STAGES, stageByKey } from './stages';

describe('stages', () => {
  it('has the six stages in pipeline order', () => {
    expect(STAGES.map((s) => s.name)).toEqual(['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']);
  });

  it('gives each stage its usual probability of close', () => {
    expect(STAGES.map((s) => s.usualProbability)).toEqual([5, 20, 45, 70, 100, 0]);
  });

  it('marks New to Negotiation as open and Won and Lost as closed', () => {
    expect(STAGES.map((s) => s.open)).toEqual([true, true, true, true, false, false]);
  });

  it('finds a stage by its key', () => {
    expect(stageByKey('proposal').usualProbability).toBe(45);
  });
});
