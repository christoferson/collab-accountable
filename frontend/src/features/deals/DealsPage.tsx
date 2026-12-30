import type { ColumnDef } from '@tanstack/react-table';
import { AlarmClock, CircleDollarSign, Handshake, Plus, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ApiError } from '../../api/client';
import { LateChip, StageChip } from '../../components/Chips';
import { DataTable } from '../../components/DataTable';
import { DeleteRecord } from '../../components/DeleteRecord';
import { Money } from '../../components/Money';
import { PageHeader, Panel, SectionBadge } from '../../components/Panel';
import { StatRow, StatTile } from '../../components/StatTiles';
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
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <RecordLink to={`/deals/${row.original.id}`}>{row.original.name}</RecordLink>,
      },
      {
        accessorKey: 'organization_name',
        header: 'Organization',
        cell: ({ row }) => (
          <RecordLink to={`/organizations/${row.original.organization_id}`}>
            {row.original.organization_name}
          </RecordLink>
        ),
      },
      {
        accessorKey: 'contact_name',
        header: 'Main contact',
        cell: ({ row }) =>
          row.original.contact_id ? (
            <RecordLink to={`/contacts/${row.original.contact_id}`}>{row.original.contact_name}</RecordLink>
          ) : (
            <span className="text-ink-2">–</span>
          ),
      },
      {
        accessorKey: 'stage',
        header: 'Stage',
        // Sorts in pipeline order, not alphabetically.
        sortingFn: (a, b) => stageByKey(a.original.stage).order - stageByKey(b.original.stage).order,
        meta: { searchText: (deal) => stageByKey(deal.stage).name },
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
        meta: { align: 'right', searchText: (deal) => `${deal.probability}%` },
        cell: ({ row }) => <span className="font-mono">{row.original.probability}%</span>,
      },
      {
        accessorKey: 'close_date',
        header: 'Close date',
        meta: { searchText: (deal) => formatDate(deal.close_date) },
        cell: ({ row }) => (
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 min-[1440px]:flex-nowrap">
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
          <RowActions
            name={row.original.name}
            onEdit={() => setEditing(row.original)}
            onDelete={() => setDeleting(row.original)}
          />
        ),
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
      <PageHeader
        title="Deals"
        action={addButton}
        badge={<SectionBadge icon={Handshake} tone="bg-marigold text-midnight" />}
      />
      {deals.data && (
        <StatRow>
          <StatTile icon={CircleDollarSign} tone="bg-cerulean text-white" label="Open deals">
            <Money
              amount={deals.data.filter((d) => stageByKey(d.stage).open).reduce((sum, d) => sum + d.value, 0)}
              className="text-[22px]"
            />
          </StatTile>
          <StatTile icon={Trophy} tone="bg-sea-green text-midnight" label="Won">
            <Money
              amount={deals.data.filter((d) => d.stage === 'won').reduce((sum, d) => sum + d.value, 0)}
              className="text-[22px]"
            />
          </StatTile>
          <StatTile icon={AlarmClock} tone="bg-raspberry text-white" label="Late deals">
            <span className="font-mono">{deals.data.filter((d) => isLate(d, today)).length}</span>
          </StatTile>
        </StatRow>
      )}
      <Panel>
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
            emptyAction={addButton}
            getRowId={(deal) => String(deal.id)}
          />
        )}
      </Panel>

      {adding && <DealForm open onOpenChange={setAdding} />}
      {editing && <DealForm key={editing.id} open onOpenChange={(open) => !open && setEditing(null)} deal={editing} />}
      <DeleteRecord
        path="/deals"
        id={deleting?.id ?? null}
        kind="deal"
        name={deleting?.name ?? ''}
        impactText={dealImpactText}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
