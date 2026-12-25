import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type DefaultValues, type FieldValues, type Path, type Resolver } from 'react-hook-form';
import type { ZodType } from 'zod';
import { ApiError } from '../api/client';

/**
 * React Hook Form with a Zod schema. A message from the server (a 422) is shown beside its field,
 * and any other failure is returned as a message about the whole form.
 */
export function useRecordForm<Values extends FieldValues>(schema: ZodType<Values>, defaults: DefaultValues<Values>) {
  const form = useForm<Values>({
    resolver: zodResolver(schema as never) as unknown as Resolver<Values>,
    defaultValues: defaults,
    mode: 'onSubmit',
  });

  /** Returns the message for the whole form, if the failure was not about a single field. */
  function showServerError(error: unknown): string | undefined {
    if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
      for (const [field, message] of Object.entries(error.fieldErrors)) {
        form.setError(field as Path<Values>, { type: 'server', message });
      }
      return undefined;
    }
    return error instanceof ApiError ? error.message : 'Something went wrong. Try again.';
  }

  return { form, showServerError };
}
