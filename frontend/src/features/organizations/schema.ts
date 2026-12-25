import { z } from 'zod';
import type { Organization, OrganizationInput } from './api';

/** The form's own checks, there to answer quickly. The backend stays the authority. */
export const organizationSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(200, 'Use 200 characters or fewer.'),
  website: z.string().trim().max(300, 'Use 300 characters or fewer.'),
  industry: z.string().trim().max(100, 'Use 100 characters or fewer.'),
  notes: z.string().trim().max(5000, 'Use 5000 characters or fewer.'),
});

export type OrganizationValues = z.infer<typeof organizationSchema>;

export const emptyOrganization: OrganizationValues = { name: '', website: '', industry: '', notes: '' };

export type EditableOrganization = Pick<Organization, 'id' | 'name' | 'website' | 'industry' | 'notes'>;

export function organizationDefaults(organization?: EditableOrganization): OrganizationValues {
  return {
    name: organization?.name ?? '',
    website: organization?.website ?? '',
    industry: organization?.industry ?? '',
    notes: organization?.notes ?? '',
  };
}

/** An empty optional box means no value. */
export function organizationPayload(values: OrganizationValues): OrganizationInput {
  return {
    name: values.name.trim(),
    website: values.website.trim() || null,
    industry: values.industry.trim() || null,
    notes: values.notes.trim() || null,
  };
}
