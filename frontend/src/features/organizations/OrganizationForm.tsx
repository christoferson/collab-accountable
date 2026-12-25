import { Field, inputClass, RecordDialog } from '../../components/RecordDialog';
import { useRecordForm } from '../../components/useRecordForm';
import { useState } from 'react';
import { useSaveOrganization } from './api';
import {
  emptyOrganization,
  organizationDefaults,
  organizationPayload,
  organizationSchema,
  type EditableOrganization,
  type OrganizationValues,
} from './schema';

/** One form for add and edit. Pass an organization to edit it. */
export function OrganizationForm({
  open,
  onOpenChange,
  organization,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization?: EditableOrganization;
}) {
  const save = useSaveOrganization(organization?.id);
  const [formError, setFormError] = useState<string>();
  const { form, showServerError } = useRecordForm<OrganizationValues>(
    organizationSchema,
    organizationDefaults(organization),
  );
  const { register, handleSubmit, reset, formState } = form;
  const errors = formState.errors;

  const submit = handleSubmit((values) => {
    setFormError(undefined);
    save.mutate(organizationPayload(values), {
      onSuccess: () => {
        onOpenChange(false);
        reset(organization ? values : emptyOrganization);
      },
      onError: (error) => setFormError(showServerError(error)),
    });
  });

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      title={organization ? 'Edit organization' : 'New organization'}
      submitLabel={organization ? 'Save changes' : 'Add organization'}
      onSubmit={() => void submit()}
      submitting={save.isPending}
      error={formError}
    >
      <Field label="Name" htmlFor="org-name" error={errors.name?.message}>
        <input
          id="org-name"
          className={inputClass}
          {...register('name')}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={errors.name ? 'org-name-error' : undefined}
          data-autofocus
        />
      </Field>
      <Field label="Website" htmlFor="org-website" error={errors.website?.message}>
        <input
          id="org-website"
          className={inputClass}
          {...register('website')}
          aria-invalid={Boolean(errors.website)}
        />
      </Field>
      <Field label="Industry" htmlFor="org-industry" error={errors.industry?.message}>
        <input
          id="org-industry"
          className={inputClass}
          {...register('industry')}
          aria-invalid={Boolean(errors.industry)}
        />
      </Field>
      <Field label="Notes" htmlFor="org-notes" error={errors.notes?.message}>
        <textarea
          id="org-notes"
          rows={4}
          className={`${inputClass} h-auto py-2`}
          {...register('notes')}
          aria-invalid={Boolean(errors.notes)}
        />
      </Field>
    </RecordDialog>
  );
}
