import { useState } from 'react';
import { useOrganizationList } from '../../api/lookups';
import { Field, inputClass, RecordDialog } from '../../components/RecordDialog';
import { useRecordForm } from '../../components/useRecordForm';
import { useSaveContact, type Contact } from './api';
import { contactPayload, contactSchema, contactStatuses, type ContactValues } from './schema';

/** One form for add and edit. Pass a contact to edit it. */
export function ContactForm({ open, onOpenChange, contact }: { open: boolean; onOpenChange: (open: boolean) => void; contact?: Omit<Contact, 'created_at' | 'organization_name'> }) {
  const organizations = useOrganizationList();
  const save = useSaveContact(contact?.id);
  const [formError, setFormError] = useState<string>();
  const { form, showServerError } = useRecordForm<ContactValues>(contactSchema, {
    name: contact?.name ?? '',
    organization_id: contact ? String(contact.organization_id) : '',
    status: contact?.status ?? 'lead',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
  });
  const { register, handleSubmit, formState } = form;
  const errors = formState.errors;

  const submit = handleSubmit((values) => {
    setFormError(undefined);
    save.mutate(contactPayload(values), {
      onSuccess: () => onOpenChange(false),
      onError: (error) => setFormError(showServerError(error)),
    });
  });

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? 'Edit contact' : 'New contact'}
      submitLabel={contact ? 'Save changes' : 'Add contact'}
      onSubmit={() => void submit()}
      submitting={save.isPending}
      error={formError}
    >
      <Field label="Name" htmlFor="contact-name" error={errors.name?.message}>
        <input id="contact-name" className={inputClass} {...register('name')} aria-invalid={Boolean(errors.name)} autoFocus />
      </Field>
      <Field label="Organization" htmlFor="contact-organization" error={errors.organization_id?.message}>
        <select id="contact-organization" className={inputClass} {...register('organization_id')} aria-invalid={Boolean(errors.organization_id)}>
          <option value="">Choose an organization</option>
          {organizations.data?.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Status" htmlFor="contact-status" error={errors.status?.message}>
        <select id="contact-status" className={inputClass} {...register('status')} aria-invalid={Boolean(errors.status)}>
          {contactStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Email" htmlFor="contact-email" error={errors.email?.message}>
        <input id="contact-email" type="email" className={inputClass} {...register('email')} aria-invalid={Boolean(errors.email)} />
      </Field>
      <Field label="Phone" htmlFor="contact-phone" error={errors.phone?.message}>
        <input id="contact-phone" className={inputClass} {...register('phone')} aria-invalid={Boolean(errors.phone)} />
      </Field>
      <Field label="Job title" htmlFor="contact-job-title" error={errors.job_title?.message}>
        <input id="contact-job-title" className={inputClass} {...register('job_title')} aria-invalid={Boolean(errors.job_title)} />
      </Field>
    </RecordDialog>
  );
}
