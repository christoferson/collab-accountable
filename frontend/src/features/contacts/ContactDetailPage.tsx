import { authorItems } from '../../components/AddedBy';
import { Avatar } from '../../components/Avatar';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { LateChip, StageChip, StatusChip } from '../../components/Chips';
import { DeleteRecord } from '../../components/DeleteRecord';
import { Money } from '../../components/Money';
import { PageHeader, Panel } from '../../components/Panel';
import { DetailList, RecordLink } from '../../components/RowActions';
import { Timeline } from '../../components/Timeline';
import { buttonClass, EmptyState, ErrorState, LoadingState } from '../../components/States';
import { formatDate, todayIso } from '../../utils/dates';
import { contactImpactText } from '../../utils/impact';
import { isLate } from '../../utils/late';
import { useContact } from './api';
import { ContactForm } from './ContactForm';

export function ContactDetailPage() {
  const id = Number(useParams().id);
  const [gone, setGone] = useState(false);
  const contact = useContact(id, !gone);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (contact.isPending) return <LoadingState label="Loading contact" />;
  if (contact.isError) {
    const notFound = contact.error instanceof ApiError && contact.error.status === 404;
    return (
      <ErrorState
        message={notFound ? 'That contact does not exist. It may have been deleted.' : 'Could not load the contact.'}
        retryLabel={notFound ? 'Back to contacts' : undefined}
        onRetry={notFound ? () => navigate('/contacts') : () => void contact.refetch()}
      />
    );
  }

  const person = contact.data;
  const today = todayIso();

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Contacts', to: '/contacts' }, { label: person.name }]}
        badge={<Avatar name={person.name} id={person.id} size="lg" />}
        title={person.name}
        subtitle={person.job_title ?? undefined}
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
              { label: 'Status', value: <StatusChip status={person.status} /> },
              {
                label: 'Organization',
                value: (
                  <RecordLink to={`/organizations/${person.organization.id}`}>{person.organization.name}</RecordLink>
                ),
              },
              { label: 'Email', value: person.email },
              { label: 'Phone', value: person.phone ? <span className="font-mono">{person.phone}</span> : null },
              { label: 'Job title', value: person.job_title },
              ...authorItems(person),
            ]}
          />
        </Panel>
        <Panel>
          <h2 className="mb-4 text-[17px] font-semibold">Deals as main contact</h2>
          {person.deals.length === 0 ? (
            <EmptyState message="Not the main contact on any deal yet." />
          ) : (
            <ul className="flex flex-col gap-3">
              {person.deals.map((deal) => (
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
        <Timeline owner={{ contactId: person.id }} />
      </div>

      {editing && <ContactForm key={person.id} open onOpenChange={setEditing} contact={person} />}
      <DeleteRecord
        path="/contacts"
        id={deleting ? person.id : null}
        kind="contact"
        name={person.name}
        impactText={contactImpactText}
        onClose={() => setDeleting(false)}
        onDeleted={() => {
          setGone(true);
          navigate('/contacts');
        }}
      />
    </>
  );
}
