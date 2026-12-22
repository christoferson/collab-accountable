import { format, parseISO } from 'date-fns';
import { z } from 'zod';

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
    follow_up_date: z.string().refine((value) => value === '' || /^\d{4}-\d{2}-\d{2}$/.test(value), 'Choose a valid date.'),
  })
  .superRefine((values, context) => {
    if (values.follow_up_date && values.occurred_at && values.follow_up_date < values.occurred_at.slice(0, 10)) {
      context.addIssue({ code: 'custom', path: ['follow_up_date'], message: "The follow-up can't be before the activity." });
    }
  });

export type ActivityValues = z.infer<typeof activitySchema>;

/** The moment is sent in UTC, and the follow-up as a plain date. An empty follow-up means none. */
export function activityPayload(values: ActivityValues) {
  return {
    type: values.type,
    description: values.description.trim(),
    occurred_at: new Date(values.occurred_at).toISOString(),
    follow_up_date: values.follow_up_date || null,
  };
}
