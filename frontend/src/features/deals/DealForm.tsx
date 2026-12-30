import { useEffect, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useContactList, useOrganizationList } from '../../api/lookups';
import { Field, inputClass, RecordDialog } from '../../components/RecordDialog';
import { useRecordForm } from '../../components/useRecordForm';
import { STAGES } from '../../utils/stages';
import { useSaveDeal } from './api';
import { dealDefaults, dealPayload, dealSchema, usualProbability, type DealValues, type EditableDeal } from './schema';

interface DealFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pass a deal to edit it. */
  deal?: EditableDeal;
  /** Fixes the stage, for the add button on a pipeline column. */
  fixedStage?: DealValues['stage'];
}

/** The rules that tie the deal form's fields together. Returns what the main contact list needs. */
function useDealFieldRules(
  { watch, setValue, getValues }: UseFormReturn<DealValues>,
  initialStage: DealValues['stage'],
) {
  const contacts = useContactList();
  const organizationId = watch('organization_id');
  const peopleHere = (contacts.data ?? []).filter((contact) => String(contact.organization_id) === organizationId);

  // A main contact has to work at the deal's organization, so a different organization clears a contact from elsewhere.
  useEffect(() => {
    const chosen = getValues('contact_id');
    if (chosen && !peopleHere.some((contact) => String(contact.id) === chosen) && contacts.data)
      setValue('contact_id', '');
  }, [organizationId, contacts.data, peopleHere, getValues, setValue]);

  // The probability follows the stage when the stage changes (D3).
  const lastStage = useRef(initialStage);
  const currentStage = watch('stage');
  useEffect(() => {
    if (currentStage !== lastStage.current) {
      lastStage.current = currentStage;
      setValue('probability', usualProbability(currentStage));
    }
  }, [currentStage, setValue]);

  return { organizationId, peopleHere, peopleLoaded: contacts.data !== undefined };
}

/** The organization, and the main contact from among the people who work there. */
function PeopleFields({
  form: { register, formState },
  organizationId,
  peopleHere,
  peopleLoaded,
}: { form: UseFormReturn<DealValues> } & ReturnType<typeof useDealFieldRules>) {
  const organizations = useOrganizationList();
  const errors = formState.errors;
  return (
    <>
      <Field label="Organization" htmlFor="deal-organization" error={errors.organization_id?.message}>
        {/* Drawn again when the list arrives: a dropdown can't show a choice it didn't have when the form filled it in. */}
        <select
          key={organizations.data ? 'listed' : 'waiting'}
          id="deal-organization"
          className={inputClass}
          {...register('organization_id')}
          aria-invalid={Boolean(errors.organization_id)}
        >
          <option value="">Choose an organization</option>
          {organizations.data?.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Main contact" htmlFor="deal-contact" error={errors.contact_id?.message}>
        <select
          key={peopleLoaded ? 'listed' : 'waiting'}
          id="deal-contact"
          className={inputClass}
          {...register('contact_id')}
          disabled={!organizationId}
          aria-invalid={Boolean(errors.contact_id)}
        >
          <option value="">{organizationId ? 'No main contact' : 'Choose an organization first'}</option>
          {peopleHere.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </select>
      </Field>
    </>
  );
}

function AmountFields({ form: { register, formState } }: { form: UseFormReturn<DealValues> }) {
  const errors = formState.errors;
  return (
    <div className="grid grid-cols-2 gap-4">
      <Field label="Value (US dollars)" htmlFor="deal-value" error={errors.value?.message}>
        <input
          id="deal-value"
          inputMode="numeric"
          className={`${inputClass} font-mono`}
          {...register('value')}
          aria-invalid={Boolean(errors.value)}
        />
      </Field>
      <Field label="Probability (%)" htmlFor="deal-probability" error={errors.probability?.message}>
        <input
          id="deal-probability"
          inputMode="numeric"
          className={`${inputClass} font-mono`}
          {...register('probability')}
          aria-invalid={Boolean(errors.probability)}
        />
      </Field>
    </div>
  );
}

/** One form for add and edit. The probability follows the stage until it is typed over. */
export function DealForm({ open, onOpenChange, deal, fixedStage }: DealFormProps) {
  const save = useSaveDeal(deal?.id);
  const [formError, setFormError] = useState<string>();
  const stage = fixedStage ?? deal?.stage ?? 'new';
  const { form, showServerError } = useRecordForm<DealValues>(dealSchema, dealDefaults(stage, deal));
  const { register, handleSubmit, formState } = form;
  const errors = formState.errors;
  const { organizationId, peopleHere, peopleLoaded } = useDealFieldRules(form, stage);

  const submit = handleSubmit((values) => {
    setFormError(undefined);
    save.mutate(dealPayload(values), {
      onSuccess: () => onOpenChange(false),
      onError: (error) => setFormError(showServerError(error)),
    });
  });

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? 'Edit deal' : 'New deal'}
      submitLabel={deal ? 'Save changes' : 'Add deal'}
      onSubmit={() => void submit()}
      submitting={save.isPending}
      error={formError}
    >
      <Field label="Name" htmlFor="deal-name" error={errors.name?.message}>
        <input
          id="deal-name"
          className={inputClass}
          {...register('name')}
          aria-invalid={Boolean(errors.name)}
          data-autofocus
        />
      </Field>
      <PeopleFields form={form} organizationId={organizationId} peopleHere={peopleHere} peopleLoaded={peopleLoaded} />
      <Field label="Stage" htmlFor="deal-stage" error={errors.stage?.message}>
        <select
          id="deal-stage"
          className={inputClass}
          {...register('stage')}
          disabled={Boolean(fixedStage)}
          aria-invalid={Boolean(errors.stage)}
        >
          {STAGES.map((option) => (
            <option key={option.key} value={option.key}>
              {option.name}
            </option>
          ))}
        </select>
      </Field>
      <AmountFields form={form} />
      <Field label="Close date" htmlFor="deal-close-date" error={errors.close_date?.message}>
        <input
          id="deal-close-date"
          type="date"
          className={`${inputClass} font-mono`}
          {...register('close_date')}
          aria-invalid={Boolean(errors.close_date)}
        />
      </Field>
    </RecordDialog>
  );
}
