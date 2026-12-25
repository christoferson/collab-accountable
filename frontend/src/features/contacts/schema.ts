import { z } from 'zod';
import type { Contact, ContactInput } from './api';

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(200, 'Use 200 characters or fewer.'),
  organization_id: z.string().min(1, 'Choose an organization.'),
  status: z.enum(['lead', 'qualified', 'customer'], { error: 'Choose lead, qualified or customer.' }),
  email: z
    .string()
    .trim()
    .max(254, 'Use 254 characters or fewer.')
    .refine(
      (value) => value === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value),
      'Enter an email address such as name@example.com.',
    ),
  phone: z.string().trim().max(50, 'Use 50 characters or fewer.'),
  job_title: z.string().trim().max(100, 'Use 100 characters or fewer.'),
});

export type ContactValues = z.infer<typeof contactSchema>;

export const contactStatuses = [
  { value: 'lead', label: 'Lead' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'customer', label: 'Customer' },
] as const;

export type EditableContact = Omit<Contact, 'created_at' | 'organization_name'>;

export function contactDefaults(contact?: EditableContact): ContactValues {
  return {
    name: contact?.name ?? '',
    organization_id: contact ? String(contact.organization_id) : '',
    status: contact?.status ?? 'lead',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
  };
}

export function contactPayload(values: ContactValues): ContactInput {
  return {
    name: values.name.trim(),
    organization_id: Number(values.organization_id),
    status: values.status,
    email: values.email.trim() || null,
    phone: values.phone.trim() || null,
    job_title: values.job_title.trim() || null,
  };
}
