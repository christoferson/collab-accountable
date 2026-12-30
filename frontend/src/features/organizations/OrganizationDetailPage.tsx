import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { authorItems } from '../../components/AddedBy';
import { Avatar } from '../../components/Avatar';
import { LateChip, StageChip, StatusChip } from '../../components/Chips';
import { DeleteRecord } from '../../components/DeleteRecord';
import { Money } from '../../components/Money';
import { PageHeader, Panel } from '../../components/Panel';
import { DetailList, RecordLink } from '../../components/RowActions';
import { buttonClass, EmptyState, ErrorState, LoadingState } from '../../components/States';
import { formatDate, todayIso } from '../../utils/dates';
import { organizationImpactText } from '../../utils/impact';
import { isLate } from '../../utils/late';
import { useOrganization } from './api';
import { OrganizationForm } from './OrganizationForm';

export function OrganizationDetailPage() {
  const id = Number(useParams().id);
  const [gone, setGone] = useState(false);
  const organization = useOrganization(id, !gone);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (organization.isPending) return <LoadingState label="Loading organization" />;
  if (organization.isError) {
    const notFound = organization.error instanceof ApiError && organization.error.status === 404;
    return (
      <ErrorState
        message={
          notFound ? 'That organization does not exist. It may have been deleted.' : 'Could not load the organization.'
        }
        retryLabel={notFound ? 'Back to organizations' : undefined}
        onRetry={notFound ? () => navigate('/organizations') : () => void organization.refetch()}
      />
    );
  }

  const org = organization.data;
  const today = todayIso();

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Organizations', to: '/organizations' }, { label: org.name }]}
        badge={<Avatar name={org.name} id={org.id} size="lg" />}
        title={org.name}
        subtitle={org.industry ?? undefined}
        action={
          <div className="flex gap-3">
            <button type="button" className={buttonClass('secondary')} onClick={() => setEditing(true)}>
              <Pencil className="size-4" aria-hidden />
              Edit
            </button>
            <button type="button" className={buttonClass('secondary')} onClick={() => setDeleting(true)}>
              <Trash2 className="size-4 text-danger-text" aria-hidden />
              Delete
            </button>
          </div>
        }
      />
      <div className="flex flex-col gap-5">
        <Panel>
          <h2 className="mb-4 text-[17px] font-semibold">Details</h2>
          <DetailList
            items={[
              { label: 'Website', value: org.website },
              { label: 'Industry', value: org.industry },
              { label: 'Notes', value: org.notes },
              ...authorItems(org),
            ]}
          />
        </Panel>
        <Panel>
          <h2 className="mb-4 text-[17px] font-semibold">Contacts</h2>
          {org.contacts.length === 0 ? (
            <EmptyState message="No contacts yet. Add one from the Contacts page." />
          ) : (
            <ul className="flex flex-col gap-3">
              {org.contacts.map((contact) => (
                <li key={contact.id} className="flex items-center justify-between gap-4">
                  <span>
                    <RecordLink to={`/contacts/${contact.id}`}>{contact.name}</RecordLink>
                    {contact.job_title && <span className="ml-2 text-ink-2">{contact.job_title}</span>}
                  </span>
                  <StatusChip status={contact.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel>
          <h2 className="mb-4 text-[17px] font-semibold">Deals</h2>
          {org.deals.length === 0 ? (
            <EmptyState message="No deals yet. Add one from the Deals page." />
          ) : (
            <ul className="flex flex-col gap-3">
              {org.deals.map((deal) => (
                <li key={deal.id} className="flex flex-wrap items-center justify-between gap-4">
                  <RecordLink to={`/deals/${deal.id}`}>{deal.name}</RecordLink>
                  <span className="flex items-center gap-3">
                    <Money amount={deal.value} />
                    <span className="font-mono whitespace-nowrap text-ink-2">{formatDate(deal.close_date)}</span>
                    {isLate(deal, today) && <LateChip />}
                    <StageChip stage={deal.stage} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {editing && <OrganizationForm key={org.id} open onOpenChange={setEditing} organization={org} />}
      <DeleteRecord
        path="/organizations"
        id={deleting ? org.id : null}
        kind="organization"
        name={org.name}
        impactText={organizationImpactText}
        onClose={() => setDeleting(false)}
        onDeleted={() => {
          setGone(true);
          navigate('/organizations');
        }}
      />
    </>
  );
}
