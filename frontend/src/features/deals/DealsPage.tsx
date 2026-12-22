import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ApiError } from '../../api/client';
import { LateChip, StageChip } from '../../components/Chips';
import { DataTable } from '../../components/DataTable';
import { DeleteRecord } from '../../components/DeleteRecord';
import { Money } from '../../components/Money';
import { PageHeader, Panel } from '../../components/Panel';
import { RecordLink, RowActions } from '../../components/RowActions';
import { buttonClass, ErrorState, LoadingState } from '../../components/States';
import { formatDate, todayIso } from '../../utils/dates';
import { dealImpactText } from '../../utils/impact';
import { isLate } from '../../utils/late';
import { stageByKey } from '../../utils/stages';
import { useDeals, type Deal } from './api';
import { DealForm } from './DealForm';

export function DealsPage() {
  const deals = useDeals();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const today = todayIso();

  const columns = useMemo<ColumnDef<Deal>[]>(
    () => [
      { accessorKey: 'name', header: 'Name', cell: ({ row }) => <RecordLink to={`/deals/${row.original.id}`}>{row.original.name}</RecordLink> },
      { accessorKey: 'organization_name', header: 'Organization', cell: ({ row }) => <RecordLink to={`/organizations/${row.original.organization_id}`}>{row.original.organization_name}</RecordLink> },
      {
        accessorKey: 'contact_name',
        header: 'Main contact',
        cell: ({ row }) => (row.original.contact_id ? <RecordLink to={`/contacts/${row.original.contact_id}`}>{row.original.contact_name}</RecordLink> : <span className="text-ink-2">–</span>),
      },
      {
        accessorKey: 'stage',
        header: 'Stage',
        // Sorts in pipeline order, not alphabetically.
        sortingFn: (a, b) => stageByKey(a.original.stage).order - stageByKey(b.original.stage).order,
        meta: { searchText: (deal) => stageByKey(deal.stage).name },
        cell: ({ row }) => <StageChip stage={row.original.stage} />,
      },
      { accessorKey: 'value', header: 'Value', meta: { align: 'right', searchText: (deal) => String(deal.value) }, cell: ({ row }) => <Money amount={row.original.value} /> },
      { accessorKey: 'probability', header: 'Probability', meta: { align: 'right', searchText: (deal) => `${deal.probability}%` }, cell: ({ row }) => <span className="font-mono">{row.original.probability}%</span> },
      {
        accessorKey: 'close_date',
        header: 'Close date',
        meta: { searchText: (deal) => formatDate(deal.close_date) },
        cell: ({ row }) => (
          <span className="inline-flex items-center gap-2 whitespace-nowrap">
            <span className="font-mono">{formatDate(row.original.close_date)}</span>
            {isLate(row.original, today) && <LateChip />}
          </span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        enableGlobalFilter: false,
        cell: ({ row }) => <RowActions name={row.original.name} onEdit={() => setEditing(row.original)} onDelete={() => setDeleting(row.original)} />,
      },
    ],
    [today],
  );

  const addButton = (
    <button type="button" className={buttonClass('primary')} onClick={() => setAdding(true)}>
      <Plus className="size-5" aria-hidden />
      New deal
    </button>
  );

  return (
    <>
      <PageHeader title="Deals" action={addButton} />
      <Panel>
        {deals.isPending && <LoadingState label="Loading deals" />}
        {deals.isError && <ErrorState message={deals.error instanceof ApiError ? deals.error.message : 'Could not load the deals.'} onRetry={() => void deals.refetch()} />}
        {deals.data && (
          <DataTable columns={columns} data={deals.data} searchLabel="Search deals" emptyMessage="No deals yet. Add the first one." emptyAction={addButton} getRowId={(deal) => String(deal.id)} />
        )}
      </Panel>

      {adding && <DealForm open onOpenChange={setAdding} />}
      {editing && <DealForm key={editing.id} open onOpenChange={(open) => !open && setEditing(null)} deal={editing} />}
      <DeleteRecord path="/deals" id={deleting?.id ?? null} kind="deal" name={deleting?.name ?? ''} impactText={dealImpactText} onClose={() => setDeleting(null)} />
    </>
  );
}
