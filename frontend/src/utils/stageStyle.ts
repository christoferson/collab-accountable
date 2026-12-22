import type { StageKey } from './stages';

/** One color per stage, used by the chips, the funnel and the pipeline. Text is chosen for contrast. */
export const STAGE_STYLE: Record<StageKey, { bg: string; text: string }> = {
  new: { bg: 'bg-sea-mist', text: 'text-midnight' },
  qualified: { bg: 'bg-cerulean', text: 'text-white' },
  proposal: { bg: 'bg-marigold', text: 'text-midnight' },
  negotiation: { bg: 'bg-coral', text: 'text-midnight' },
  won: { bg: 'bg-sea-green', text: 'text-midnight' },
  lost: { bg: 'bg-midnight', text: 'text-white' },
};

export const STATUS_STYLE = {
  lead: { bg: 'bg-sea-mist', text: 'text-midnight', label: 'Lead' },
  qualified: { bg: 'bg-cerulean', text: 'text-white', label: 'Qualified' },
  customer: { bg: 'bg-sea-green', text: 'text-midnight', label: 'Customer' },
} as const;

export type ContactStatus = keyof typeof STATUS_STYLE;
