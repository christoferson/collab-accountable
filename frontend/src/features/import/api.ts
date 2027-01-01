import { useMutation } from '@tanstack/react-query';
import { api, ApiError, type Schemas } from '../../api/client';
import type { StageKey } from '../../utils/stages';

export type Preview = Schemas['ImportPreview'];
export type ImportResult = Schemas['ImportResult'];
export type RowNote = Schemas['RowNote'];

/** The stages chosen by the person, by the key of the stage in the file. */
export type Choices = Record<string, StageKey>;

function upload(files: File[], choices: Choices): FormData {
  const form = new FormData();
  for (const file of files) form.append('files', file);
  form.append('stages', JSON.stringify(choices));
  return form;
}

export const usePreview = () =>
  useMutation({ mutationFn: (files: File[]) => api.post<Preview>('/import/preview', upload(files, {})) });

export const useImport = () =>
  useMutation({
    mutationFn: ({ files, choices }: { files: File[]; choices: Choices }) =>
      api.post<ImportResult>('/import', upload(files, choices)),
  });

/** What to tell the person. A refused file or stage comes with its own words. */
export function problem(error: Error): string {
  if (error instanceof ApiError) return error.fieldErrors.files ?? error.fieldErrors.stages ?? error.message;
  return 'Something went wrong. Try again.';
}
