import { useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ApiError } from '../../api/client';
import { DataTable } from '../../components/DataTable';
import { DeleteRecord } from '../../components/DeleteRecord';
import { PageHeader, Panel } from '../../components/Panel';
import { RecordLink, RowActions } from '../../components/RowActions';
import { buttonClass, ErrorState, LoadingState } from '../../components/States';
import { organizationImpactText } from '../../utils/impact';
import { useOrganizations, type Organization } from './api';
import { OrganizationForm } from './OrganizationForm';

export function OrganizationsPage() {
  const organizations = useOrganizations();
  const queryClient = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [deleting, setDeleting] = useState<Organization | null>(null);

  const columns = useMemo<ColumnDef<Organization>[]>(
    () => [
      { accessorKey: 'name', header: 'Name', cell: ({ row }) => <RecordLink to={`/organizations/${row.original.id}`}>{row.original.name}</RecordLink> },
      { accessorKey: 'industry', header: 'Industry' },
      { accessorKey: 'website', header: 'Website' },
      { accessorKey: 'contact_count', header: 'Contacts', meta: { align: 'right' }, cell: ({ row }) => <span className="font-mono">{row.original.contact_count}</span> },
      { accessorKey: 'deal_count', header: 'Deals', meta: { align: 'right' }, cell: ({ row }) => <span className="font-mono">{row.original.deal_count}</span> },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        enableGlobalFilter: false,
        cell: ({ row }) => <RowActions name={row.original.name} onEdit={() => setEditing(row.original)} onDelete={() => setDeleting(row.original)} />,
      },
    ],
    [],
  );

  const addButton = (
    <button type="button" className={buttonClass('primary')} onClick={() => setAdding(true)}>
      <Plus className="size-5" aria-hidden />
      New organization
    </button>
  );

  return (
    <>
      <PageHeader title="Organizations" action={addButton} />
      <Panel>
        {organizations.isPending && <LoadingState label="Loading organizations" />}
        {organizations.isError && (
          <ErrorState
            message={organizations.error instanceof ApiError ? organizations.error.message : 'Could not load the organizations.'}
            onRetry={() => void organizations.refetch()}
          />
        )}
        {organizations.data && (
          <DataTable
            columns={columns}
            data={organizations.data}
            searchLabel="Search organizations"
            emptyMessage="No organizations yet. Add the first one."
            emptyAction={addButton}
            getRowId={(organization) => String(organization.id)}
          />
        )}
      </Panel>

      {adding && <OrganizationForm open onOpenChange={setAdding} />}
      {editing && <OrganizationForm key={editing.id} open onOpenChange={(open) => !open && setEditing(null)} organization={editing} />}
      <DeleteRecord
        path="/organizations"
        id={deleting?.id ?? null}
        kind="organization"
        name={deleting?.name ?? ''}
        impactText={organizationImpactText}
        onClose={() => setDeleting(null)}
        onDeleted={() => void queryClient.invalidateQueries()}
      />
    </>
  );
}
