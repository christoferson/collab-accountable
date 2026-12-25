import { z } from 'zod';
import { todayIso } from '../../utils/dates';
import { STAGES, stageByKey, type StageKey } from '../../utils/stages';
import type { Deal, DealCreate } from './api';

const stageKeys = STAGES.map((stage) => stage.key) as [StageKey, ...StageKey[]];

export const dealSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(200, 'Use 200 characters or fewer.'),
  organization_id: z.string().min(1, 'Choose an organization.'),
  /** Empty means no main contact. */
  contact_id: z.string(),
  stage: z.enum(stageKeys, { error: 'Choose a stage.' }),
  value: z
    .string()
    .trim()
    .min(1, 'Enter an amount in US dollars.')
    .regex(/^\d+$/, 'Enter a whole number of US dollars, 0 or more.'),
  probability: z
    .string()
    .trim()
    .min(1, 'Enter a probability from 0 to 100.')
    .refine((text) => /^\d+$/.test(text) && Number(text) <= 100, 'Enter a probability from 0 to 100.'),
  close_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a close date.'),
});

export type DealValues = z.infer<typeof dealSchema>;

/** A new deal starts at its stage's usual probability, and so does a deal whose stage changes. */
export function usualProbability(stage: StageKey): string {
  return String(stageByKey(stage).usualProbability);
}

export type EditableDeal = Pick<
  Deal,
  'id' | 'name' | 'organization_id' | 'contact_id' | 'stage' | 'value' | 'probability' | 'close_date'
>;

export function dealDefaults(stage: StageKey, deal?: EditableDeal): DealValues {
  return {
    name: deal?.name ?? '',
    organization_id: deal ? String(deal.organization_id) : '',
    contact_id: deal?.contact_id ? String(deal.contact_id) : '',
    stage,
    value: deal ? String(deal.value) : '',
    probability: deal ? String(deal.probability) : usualProbability(stage),
    close_date: deal?.close_date ?? todayIso(),
  };
}

export function dealPayload(values: DealValues): DealCreate {
  return {
    name: values.name.trim(),
    organization_id: Number(values.organization_id),
    contact_id: values.contact_id ? Number(values.contact_id) : null,
    stage: values.stage,
    value: Number(values.value),
    probability: Number(values.probability),
    close_date: values.close_date,
  };
}
