import { useState } from 'react';
import { useEditActivity, useLogActivity, type Activity, type TimelineOwner } from '../api/activities';
import { activityPayload, activitySchema, activityTypes, toLocalInput, type ActivityValues } from '../utils/activity';
import { Field, inputClass, RecordDialog } from './RecordDialog';
import { useRecordForm } from './useRecordForm';

interface ActivityFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The contact or deal the activity is logged on. */
  owner: TimelineOwner;
  /** Pass an activity to edit it. */
  activity?: Pick<Activity, 'id' | 'type' | 'description' | 'occurred_at' | 'follow_up_date'>;
}

/** One form to log an activity and to edit it. The time it happened starts at now. */
export function ActivityForm({ open, onOpenChange, owner, activity }: ActivityFormProps) {
  const log = useLogActivity();
  const edit = useEditActivity(activity?.id ?? 0);
  const [formError, setFormError] = useState<string>();
  const { form, showServerError } = useRecordForm<ActivityValues>(activitySchema, {
    type: activity && activity.type !== 'stage_change' ? activity.type : 'call',
    description: activity?.description ?? '',
    occurred_at: toLocalInput(activity?.occurred_at ?? new Date()),
    follow_up_date: activity?.follow_up_date ?? '',
  });
  const { register, handleSubmit, formState } = form;
  const errors = formState.errors;
  const pending = log.isPending || edit.isPending;

  const submit = handleSubmit((values) => {
    setFormError(undefined);
    const payload = activityPayload(values);
    const options = { onSuccess: () => onOpenChange(false), onError: (error: unknown) => setFormError(showServerError(error)) };
    if (activity) edit.mutate(payload, options);
    else log.mutate({ ...payload, ...('contactId' in owner ? { contact_id: owner.contactId } : { deal_id: owner.dealId }) }, options);
  });

  return (
    <RecordDialog
      open={open}
      onOpenChange={onOpenChange}
      title={activity ? 'Edit activity' : 'Log activity'}
      submitLabel={activity ? 'Save changes' : 'Log activity'}
      onSubmit={() => void submit()}
      submitting={pending}
      error={formError}
    >
      <Field label="Type" htmlFor="activity-type" error={errors.type?.message}>
        <select id="activity-type" className={inputClass} {...register('type')} aria-invalid={Boolean(errors.type)}>
          {activityTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Description" htmlFor="activity-description" error={errors.description?.message}>
        <textarea id="activity-description" rows={4} className={`${inputClass} h-auto py-2`} {...register('description')} aria-invalid={Boolean(errors.description)} autoFocus />
      </Field>
      <Field label="When it happened" htmlFor="activity-when" error={errors.occurred_at?.message}>
        <input id="activity-when" type="datetime-local" className={`${inputClass} font-mono`} {...register('occurred_at')} aria-invalid={Boolean(errors.occurred_at)} />
      </Field>
      <Field label="Follow up by (optional)" htmlFor="activity-follow-up" error={errors.follow_up_date?.message}>
        <input id="activity-follow-up" type="date" className={`${inputClass} font-mono`} {...register('follow_up_date')} aria-invalid={Boolean(errors.follow_up_date)} />
      </Field>
    </RecordDialog>
  );
}
