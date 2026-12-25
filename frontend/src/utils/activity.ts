import { format, parseISO } from 'date-fns';
import { z } from 'zod';
import type { Activity } from '../api/activities';

export const activityTypes = [
  { value: 'note', label: 'Note' },
  { value: 'call', label: 'Call' },
  { value: 'email', label: 'Email' },
] as const;

export type LoggedType = (typeof activityTypes)[number]['value'];

/** The value a datetime-local box wants: local time, to the minute. */
export function toLocalInput(moment: Date | string): string {
  return format(typeof moment === 'string' ? parseISO(moment) : moment, "yyyy-MM-dd'T'HH:mm");
}

export const activitySchema = z
  .object({
    type: z.enum(['note', 'call', 'email'], { error: 'Choose note, call or email.' }),
    description: z.string().trim().min(1, 'Enter a description.').max(5000, 'Use 5000 characters or fewer.'),
    occurred_at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, 'Choose when it happened.'),
    follow_up_date: z
      .string()
      .refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Choose a valid date.'),
  })
  .superRefine((values, context) => {
    if (values.follow_up_date && values.occurred_at && values.follow_up_date < values.occurred_at.slice(0, 10)) {
      context.addIssue({
        code: 'custom',
        path: ['follow_up_date'],
        message: "The follow-up can't be before the activity.",
      });
    }
  });

export type ActivityValues = z.infer<typeof activitySchema>;

export type EditableActivity = Pick<Activity, 'id' | 'type' | 'description' | 'occurred_at' | 'follow_up_date'>;

/** What the form starts with. The time it happened starts at now. */
export function activityDefaults(activity?: EditableActivity): ActivityValues {
  return {
    type: activity && activity.type !== 'stage_change' ? activity.type : 'call',
    description: activity?.description ?? '',
    occurred_at: toLocalInput(activity?.occurred_at ?? new Date()),
    follow_up_date: activity?.follow_up_date ?? '',
  };
}

/** The moment is sent in UTC, and the follow-up as a plain date. An empty follow-up means none. */
export function activityPayload(values: ActivityValues) {
  return {
    type: values.type,
    description: values.description.trim(),
    occurred_at: new Date(values.occurred_at).toISOString(),
    follow_up_date: values.follow_up_date || null,
  };
}
