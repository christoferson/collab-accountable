import { useState } from 'react';
import { ApiError } from '../../api/client';
import { PageHeader, Panel } from '../../components/Panel';
import { Field, inputClass } from '../../components/RecordDialog';
import { buttonClass, ErrorState, LoadingState } from '../../components/States';
import { useRecordForm } from '../../components/useRecordForm';
import { formatDateTime } from '../../utils/dates';
import { useSaveSettings, useSettings, type Settings } from './api';
import { settingsPayload, settingsSchema, settingsValues, type SettingsValues } from './schema';

/** The boxes are filled once, so a later fetch doesn't overwrite what someone is typing. */
function SettingsForm({ settings }: { settings: Settings }) {
  const save = useSaveSettings();
  const [formError, setFormError] = useState<string>();
  const { form, showServerError } = useRecordForm<SettingsValues>(settingsSchema, settingsValues(settings));
  const { register, handleSubmit, reset, formState } = form;
  const { errors, isDirty } = formState;

  const submit = handleSubmit((values) => {
    // The button stays focusable while it waits, so the focus isn't lost. This stops a second save.
    if (save.isPending) return;
    setFormError(undefined);
    save.mutate(settingsPayload(values), {
      onSuccess: (saved) => reset(settingsValues(saved)),
      onError: (error) => setFormError(showServerError(error)),
    });
  });

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex max-w-md flex-col gap-4">
      <Field label="Company name" htmlFor="company-name" error={errors.company_name?.message}>
        <input
          id="company-name"
          className={inputClass}
          {...register('company_name')}
          aria-invalid={Boolean(errors.company_name)}
          aria-describedby={errors.company_name ? 'company-name-error' : undefined}
        />
      </Field>
      <div>
        <Field
          label="Days before a deal is going cold"
          htmlFor="cold-after-days"
          error={errors.cold_after_days?.message}
        >
          <input
            id="cold-after-days"
            inputMode="numeric"
            className={`${inputClass} max-w-32 font-mono`}
            {...register('cold_after_days')}
            aria-invalid={Boolean(errors.cold_after_days)}
            aria-describedby={
              errors.cold_after_days ? 'cold-after-days-error cold-after-days-help' : 'cold-after-days-help'
            }
          />
        </Field>
        <p id="cold-after-days-help" className="mt-1 text-sm text-ink-2">
          An open deal with no activity for this long is listed as going cold on Insights.
        </p>
      </div>
      {formError && (
        <p role="alert" className="font-semibold text-danger-text">
          {formError}
        </p>
      )}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          aria-disabled={save.isPending}
          className={`${buttonClass('primary')} aria-disabled:opacity-60`}
        >
          Save
        </button>
        <p role="status" className="font-semibold">
          {save.isSuccess && !isDirty ? 'Settings saved' : ''}
        </p>
      </div>
      {settings.changed_at && (
        <p className="text-sm text-ink-2">
          Last changed by {settings.changed_by} on {formatDateTime(settings.changed_at)}
        </p>
      )}
    </form>
  );
}

export function SettingsPage() {
  const settings = useSettings();

  return (
    <>
      <PageHeader title="Company settings" subtitle="Shared by everyone who signs in." />
      <Panel className="break-words">
        {settings.isPending && <LoadingState label="Loading the settings" />}
        {settings.isError && !settings.data && (
          <ErrorState
            message={settings.error instanceof ApiError ? settings.error.message : 'Could not load the settings.'}
            onRetry={() => void settings.refetch()}
          />
        )}
        {settings.data && <SettingsForm settings={settings.data} />}
      </Panel>
    </>
  );
}
