import { authorItems } from '../../components/AddedBy';
import { Handshake, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { LateChip, StageChip } from '../../components/Chips';
import { DeleteRecord } from '../../components/DeleteRecord';
import { Money } from '../../components/Money';
import { PageHeader, Panel, SectionBadge } from '../../components/Panel';
import { DetailList, RecordLink } from '../../components/RowActions';
import { Timeline } from '../../components/Timeline';
import { buttonClass, ErrorState, LoadingState } from '../../components/States';
import { formatDate, todayIso } from '../../utils/dates';
import { dealImpactText } from '../../utils/impact';
import { isLate } from '../../utils/late';
import { useDeal } from './api';
import { DealForm } from './DealForm';

export function DealDetailPage() {
  const id = Number(useParams().id);
  const [gone, setGone] = useState(false);
  const deal = useDeal(id, !gone);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (deal.isPending) return <LoadingState label="Loading deal" />;
  if (deal.isError) {
    const notFound = deal.error instanceof ApiError && deal.error.status === 404;
    return (
      <ErrorState
        message={notFound ? 'That deal does not exist. It may have been deleted.' : 'Could not load the deal.'}
        retryLabel={notFound ? 'Back to deals' : undefined}
        onRetry={notFound ? () => navigate('/deals') : () => void deal.refetch()}
      />
    );
  }

  const d = deal.data;

  return (
    <>
      <PageHeader
        crumbs={[{ label: 'Deals', to: '/deals' }, { label: d.name }]}
        badge={<SectionBadge icon={Handshake} tone="bg-marigold text-midnight" />}
        title={d.name}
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
      <Panel>
        <h2 className="mb-4 text-[17px] font-semibold">Details</h2>
        <DetailList
          items={[
            { label: 'Stage', value: <StageChip stage={d.stage} /> },
            { label: 'Value', value: <Money amount={d.value} /> },
            { label: 'Probability', value: <span className="font-mono">{d.probability}%</span> },
            {
              label: 'Close date',
              value: (
                <span className="inline-flex items-center gap-2">
                  <span className="font-mono">{formatDate(d.close_date)}</span>
                  {isLate(d, todayIso()) && <LateChip />}
                </span>
              ),
            },
            {
              label: 'Organization',
              value: <RecordLink to={`/organizations/${d.organization.id}`}>{d.organization.name}</RecordLink>,
            },
            {
              label: 'Main contact',
              value: d.contact ? <RecordLink to={`/contacts/${d.contact.id}`}>{d.contact.name}</RecordLink> : null,
            },
            ...authorItems(d),
          ]}
        />
      </Panel>
      <div className="mt-5">
        <Timeline owner={{ dealId: d.id }} />
      </div>

      {editing && <DealForm key={d.id} open onOpenChange={setEditing} deal={d} />}
      <DeleteRecord
        path="/deals"
        id={deleting ? d.id : null}
        kind="deal"
        name={d.name}
        impactText={dealImpactText}
        onClose={() => setDeleting(false)}
        onDeleted={() => {
          setGone(true);
          navigate('/deals');
        }}
      />
    </>
  );
}
