import type { ColumnDef } from '@tanstack/react-table';
import { BadgeCheck, Plus, UserCheck, UserPlus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ApiError } from '../../api/client';
import { StatusChip } from '../../components/Chips';
import { StatRow, StatTile } from '../../components/StatTiles';
import { DataTable } from '../../components/DataTable';
import { DeleteRecord } from '../../components/DeleteRecord';
import { PageHeader, Panel, SectionBadge } from '../../components/Panel';
import { RecordLink, RowActions } from '../../components/RowActions';
import { buttonClass, ErrorState, LoadingState } from '../../components/States';
import { contactImpactText } from '../../utils/impact';
import { useContacts, type Contact } from './api';
import { ContactForm } from './ContactForm';

type Filter = 'all' | Contact['status'];
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'lead', label: 'Lead' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'customer', label: 'Customer' },
];

function ContactStats({ contacts }: { contacts: Contact[] }) {
  const countOf = (status: Contact['status']) => contacts.filter((contact) => contact.status === status).length;
  return (
    <StatRow>
      <StatTile icon={Users} tone="bg-coral text-midnight" label="Contacts">
        <span className="font-mono">{contacts.length}</span>
      </StatTile>
      <StatTile icon={UserPlus} tone="bg-sea-mist text-midnight" label="Leads">
        <span className="font-mono">{countOf('lead')}</span>
      </StatTile>
      <StatTile icon={UserCheck} tone="bg-cerulean text-white" label="Qualified">
        <span className="font-mono">{countOf('qualified')}</span>
      </StatTile>
      <StatTile icon={BadgeCheck} tone="bg-sea-green text-midnight" label="Customers">
        <span className="font-mono">{countOf('customer')}</span>
      </StatTile>
    </StatRow>
  );
}

function EmailAddress({ email }: { email: string | null | undefined }) {
  if (!email) return null;
  const [name, domain] = email.split('@');
  return (
    <>
      {name}@<wbr />
      {domain}
    </>
  );
}

function DeleteContact({ contact, onClose }: { contact: Contact | null; onClose: () => void }) {
  return (
    <DeleteRecord
      path="/contacts"
      id={contact?.id ?? null}
      kind="contact"
      name={contact?.name ?? ''}
      impactText={contactImpactText}
      onClose={onClose}
    />
  );
}

export function ContactsPage() {
  const contacts = useContacts();
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const columns = useMemo<ColumnDef<Contact>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => <RecordLink to={`/contacts/${row.original.id}`}>{row.original.name}</RecordLink>,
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
      { accessorKey: 'job_title', header: 'Job title' },
      {
        accessorKey: 'email',
        header: 'Email',
        // A long address may wrap after the @, so that the row's buttons stay on screen.
        cell: ({ row }) => <EmailAddress email={row.original.email} />,
      },
      {
        accessorKey: 'phone',
        header: 'Phone',
        cell: ({ row }) => <span className="font-mono whitespace-nowrap">{row.original.phone}</span>,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusChip status={row.original.status} />,
        meta: { searchText: (contact) => contact.status },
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
    [],
  );

  const shown = useMemo(
    () => (contacts.data ?? []).filter((contact) => filter === 'all' || contact.status === filter),
    [contacts.data, filter],
  );

  const addButton = (
    <button type="button" className={buttonClass('primary')} onClick={() => setAdding(true)}>
      <Plus className="size-5" aria-hidden />
      New contact
    </button>
  );

  const statusFilter = (
    <div role="group" aria-label="Filter by status" className="flex gap-1 rounded-control bg-page p-1">
      {FILTERS.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={filter === option.value}
          onClick={() => setFilter(option.value)}
          className={`h-8 rounded-[6px] px-3 font-semibold ${filter === option.value ? 'bg-panel shadow-panel' : 'text-ink-2 hover:text-ink'}`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );

  const everyContact = contacts.data?.length ?? 0;

  return (
    <>
      <PageHeader
        title="Contacts"
        action={addButton}
        badge={<SectionBadge icon={Users} tone="bg-coral text-midnight" />}
      />
      {contacts.data && <ContactStats contacts={contacts.data} />}
      <Panel>
        {contacts.isPending && <LoadingState label="Loading contacts" />}
        {contacts.isError && (
          <ErrorState
            message={contacts.error instanceof ApiError ? contacts.error.message : 'Could not load the contacts.'}
            onRetry={() => void contacts.refetch()}
          />
        )}
        {contacts.data && (
          <DataTable
            columns={columns}
            data={shown}
            searchLabel="Search contacts"
            toolbar={everyContact > 0 ? statusFilter : undefined}
            emptyMessage={everyContact > 0 ? 'No contacts with that status.' : 'No contacts yet. Add the first one.'}
            emptyAction={everyContact === 0 ? addButton : undefined}
            getRowId={(contact) => String(contact.id)}
          />
        )}
      </Panel>

      {adding && <ContactForm open onOpenChange={setAdding} />}
      {editing && (
        <ContactForm key={editing.id} open onOpenChange={(open) => !open && setEditing(null)} contact={editing} />
      )}
      <DeleteContact contact={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
