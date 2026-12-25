import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../api/client';
import { DeleteConfirm } from './DeleteConfirm';

interface DeleteRecordProps<Impact> {
  /** The collection path, such as "/organizations". */
  path: string;
  id: number | null;
  /** "organization", "contact" or "deal". */
  kind: string;
  name: string;
  impactText: (impact: Impact) => string;
  onClose: () => void;
  onDeleted?: () => void;
}

/** Asks the server what a delete would remove, says so, and deletes only when confirmed. */
export function DeleteRecord<Impact>({
  path,
  id,
  kind,
  name,
  impactText,
  onClose,
  onDeleted,
}: DeleteRecordProps<Impact>) {
  const open = id !== null;
  const queryClient = useQueryClient();
  const impact = useQuery({
    queryKey: ['delete-impact', path, id],
    queryFn: () => api.get<Impact>(`${path}/${id}/delete-impact`),
    enabled: open,
    staleTime: 0,
    gcTime: 0,
  });
  const remove = useMutation({
    mutationFn: () => api.delete(`${path}/${id}`),
    onSuccess: () => {
      // The record is gone, so nothing may ask the server for it again: not this dialog's count, and not its page.
      queryClient.removeQueries({ queryKey: ['delete-impact'] });
      queryClient.removeQueries({ queryKey: [path.slice(1), id] });
      onClose();
      onDeleted?.();
    },
  });

  const consequences = impact.isPending
    ? 'Checking what else will be deleted.'
    : impact.isError
      ? 'Could not check what else will be deleted.'
      : impactText(impact.data);
  const error = remove.error instanceof ApiError ? remove.error.message : undefined;

  return (
    <DeleteConfirm
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          remove.reset();
          onClose();
        }
      }}
      kind={kind}
      name={name}
      consequences={consequences}
      onConfirm={() => remove.mutate()}
      deleting={remove.isPending}
      confirmDisabled={!impact.isSuccess}
      error={error}
    />
  );
}
