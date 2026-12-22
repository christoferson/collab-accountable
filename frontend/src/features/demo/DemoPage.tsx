import { useQuery } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { api, ApiError, type Schemas } from '../../api/client';
import { LateChip, StageChip } from '../../components/Chips';
import { DataTable } from '../../components/DataTable';
import { DeleteConfirm } from '../../components/DeleteConfirm';
import { Money } from '../../components/Money';
import { PageHeader, Panel } from '../../components/Panel';
import { Field, inputClass, RecordDialog } from '../../components/RecordDialog';
import { buttonClass, ErrorState, LoadingState } from '../../components/States';
import { formatDate, todayIso } from '../../utils/dates';
import { isLate } from '../../utils/late';
import { organizationImpactText } from '../../utils/impact';

type Deal = Schemas['DealListItem'];

/**
 * A temporary page for checking the shared pieces by hand: a table with search and sorting, the record dialog,
 * the delete confirmation, and the loading, empty and error states. It is removed in Phase 8.
 */
export function DemoPage() {
  const deals = useQuery({ queryKey: ['demo', 'deals'], queryFn: () => api.get<Deal[]>('/deals') });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const today = todayIso();

  const columns: ColumnDef<Deal>[] = [
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'organization_name', header: 'Organization' },
    {
      accessorKey: 'stage',
      header: 'Stage',
      cell: ({ row }) => <StageChip stage={row.original.stage} />,
    },
    {
      accessorKey: 'value',
      header: 'Value',
      meta: { align: 'right', searchText: (deal) => String(deal.value) },
      cell: ({ row }) => <Money amount={row.original.value} />,
    },
    {
      accessorKey: 'probability',
      header: 'Probability',
      meta: { align: 'right' },
      cell: ({ row }) => <span className="font-mono">{row.original.probability}%</span>,
    },
    {
      accessorKey: 'close_date',
      header: 'Close date',
      meta: { searchText: (deal) => formatDate(deal.close_date) },
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="font-mono whitespace-nowrap">{formatDate(row.original.close_date)}</span>
          {isLate(row.original, today) && <LateChip />}
        </span>
      ),
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Actions</span>,
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => (
        <span className="flex justify-end gap-1">
          <button type="button" aria-label={`Edit ${row.original.name}`} title="Edit" className="grid size-9 place-items-center rounded-control hover:bg-white" onClick={() => setDialogOpen(true)}>
            <Pencil className="size-4" aria-hidden />
          </button>
          <button type="button" aria-label={`Delete ${row.original.name}`} title="Delete" className="grid size-9 place-items-center rounded-control text-raspberry hover:bg-white" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        </span>
      ),
    },
  ];

  function submit() {
    if (!name.trim()) {
      setFieldError('Enter a name.');
      return;
    }
    setFieldError(undefined);
    setDialogOpen(false);
  }

  return (
    <>
      <PageHeader
        title="Shared pieces"
        subtitle="A temporary page to check the table, dialogs and states. It is removed in Phase 8."
        action={
          <button type="button" className={buttonClass('primary')} onClick={() => setDialogOpen(true)}>
            New record
          </button>
        }
      />
      <Panel>
        <h2 className="mb-4 text-[17px] font-semibold">Table with search and sorting</h2>
        {deals.isPending && <LoadingState label="Loading deals" />}
        {deals.isError && (
          <ErrorState
            message={deals.error instanceof ApiError ? deals.error.message : 'Could not load the deals.'}
            onRetry={() => void deals.refetch()}
          />
        )}
        {deals.data && (
          <DataTable
            columns={columns}
            data={deals.data}
            searchLabel="Search deals"
            emptyMessage="No deals yet. Add the first one."
            getRowId={(deal) => String(deal.id)}
          />
        )}
      </Panel>

      <RecordDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="New record"
        submitLabel="Save"
        onSubmit={submit}
      >
        <Field label="Name" htmlFor="demo-name" error={fieldError}>
          <input
            id="demo-name"
            className={inputClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? 'demo-name-error' : undefined}
          />
        </Field>
      </RecordDialog>

      <DeleteConfirm
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        kind="organization"
        name="Northwind Logistics"
        consequences={organizationImpactText({ contacts: 3, deals: 4, activities: 12 })}
        onConfirm={() => setDeleteOpen(false)}
      />
    </>
  );
}
