import { z } from 'zod';
import type { Settings, SettingsInput } from './api';

const DAYS = 'Enter a whole number from 1 to 365.';

/** The form's own checks, there to answer quickly. The backend stays the authority. */
export const settingsSchema = z.object({
  company_name: z.string().trim().max(100, 'Use 100 characters or fewer.'),
  cold_after_days: z
    .string()
    .trim()
    .refine((text) => /^\d+$/.test(text) && Number(text) >= 1 && Number(text) <= 365, DAYS),
});

export type SettingsValues = z.infer<typeof settingsSchema>;

export function settingsValues(settings: Settings): SettingsValues {
  return { company_name: settings.company_name ?? '', cold_after_days: String(settings.cold_after_days) };
}

/** An empty name box means no name. */
export function settingsPayload(values: SettingsValues): SettingsInput {
  return { company_name: values.company_name.trim() || null, cold_after_days: Number(values.cold_after_days) };
}
