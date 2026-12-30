import { ArrowRightLeft, Mail, Pencil, Phone, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useDeleteActivity, useEditActivity, useTimeline, type Activity, type TimelineOwner } from '../api/activities';
import { formatDate, formatDateTime } from '../utils/dates';
import { ActivityForm } from './ActivityForm';
import { AddedBy } from './AddedBy';
import { DeleteConfirm } from './DeleteConfirm';
import { Panel } from './Panel';
import { buttonClass, EmptyState, ErrorState, LoadingState } from './States';

const ICONS = { note: StickyNote, call: Phone, email: Mail, stage_change: ArrowRightLeft } as const;
const TYPE_NAMES = { note: 'Note', call: 'Call', email: 'Email', stage_change: 'Stage change' } as const;

function FollowUpStatus({ activity }: { activity: Activity }) {
  if (!activity.follow_up_date) return null;
  if (activity.done)
    return <span className="font-semibold text-green-text">Done, was due {formatDate(activity.follow_up_date)}</span>;
  if (activity.overdue)
    return (
      <span className="font-semibold text-danger-text">Overdue, was due {formatDate(activity.follow_up_date)}</span>
    );
  return <span className="text-ink-2">Follow up by {formatDate(activity.follow_up_date)}</span>;
}

function Entry({ activity, onEdit, onDelete }: { activity: Activity; onEdit: () => void; onDelete: () => void }) {
  const edit = useEditActivity(activity.id);
  const Icon = ICONS[activity.type];
  const automatic = activity.type === 'stage_change';

  return (
    <li className="grid grid-cols-[38px_1fr_auto] items-start gap-3 py-3">
      <span
        className={`grid size-[38px] place-items-center rounded-full ${automatic ? 'bg-sea-mist text-midnight' : 'bg-page'}`}
        title={TYPE_NAMES[activity.type]}
      >
        <Icon className="size-[18px]" aria-label={TYPE_NAMES[activity.type]} />
      </span>
      <div className="min-w-0">
        <p className="font-semibold break-words">{activity.description}</p>
        <p className="text-sm text-ink-2">
          <span className="font-mono">{formatDateTime(activity.occurred_at)}</span>
          {' · '}
          <AddedBy name={activity.added_by} />
          {activity.deal_name && activity.deal_id !== null && (
            <>
              {' · '}
              <Link to={`/deals/${activity.deal_id}`} className="font-medium text-link hover:underline">
                {activity.deal_name}
              </Link>
            </>
          )}
        </p>
        {activity.follow_up_date && (
          <p className="mt-1 flex flex-wrap items-center gap-3 text-sm">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                className="size-4 accent-sea-green"
                checked={activity.done}
                disabled={edit.isPending}
                onChange={(event) => edit.mutate({ done: event.target.checked })}
                aria-label={`Mark done: ${activity.description}`}
              />
              <FollowUpStatus activity={activity} />
            </label>
          </p>
        )}
        {edit.error instanceof ApiError && (
          <p role="alert" className="mt-1 text-sm font-semibold text-danger-text">
            {edit.error.message}
          </p>
        )}
      </div>
      {!automatic && (
        <span className="flex gap-1">
          <button
            type="button"
            aria-label={`Edit ${TYPE_NAMES[activity.type].toLowerCase()}: ${activity.description}`}
            title="Edit"
            onClick={onEdit}
            className="grid size-9 place-items-center rounded-control hover:bg-page"
          >
            <Pencil className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            aria-label={`Delete ${TYPE_NAMES[activity.type].toLowerCase()}: ${activity.description}`}
            title="Delete"
            onClick={onDelete}
            className="grid size-9 place-items-center rounded-control text-danger-text hover:bg-page"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </span>
      )}
    </li>
  );
}

function DeleteActivity({ activity, onClose }: { activity: Activity | null; onClose: () => void }) {
  return activity ? <DeleteActivityDialog key={activity.id} activity={activity} onClose={onClose} /> : null;
}

function DeleteActivityDialog({ activity, onClose }: { activity: Activity; onClose: () => void }) {
  const remove = useDeleteActivity(activity.id);
  return (
    <DeleteConfirm
      open
      onOpenChange={(open) => !open && onClose()}
      kind={TYPE_NAMES[activity.type].toLowerCase()}
      name={activity.description}
      consequences="Nothing else will be deleted."
      onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
      deleting={remove.isPending}
      error={remove.error instanceof ApiError ? remove.error.message : undefined}
    />
  );
}

/** A contact's or deal's timeline, newest first, with a button to log an activity. */
export function Timeline({ owner }: { owner: TimelineOwner }) {
  const timeline = useTimeline(owner);
  const [logging, setLogging] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  const logButton = (
    <button type="button" className={buttonClass('primary')} onClick={() => setLogging(true)}>
      <Plus className="size-5" aria-hidden />
      Log activity
    </button>
  );

  return (
    <Panel>
      <div className="mb-2 flex items-center justify-between gap-4">
        <h2 className="text-[17px] font-semibold">Timeline</h2>
        {logButton}
      </div>
      {timeline.isPending && <LoadingState label="Loading timeline" />}
      {timeline.isError && (
        <ErrorState message="Could not load the timeline." onRetry={() => void timeline.refetch()} />
      )}
      {timeline.data && timeline.data.length === 0 && (
        <EmptyState message="Nothing logged yet. Log the first call, email or note." />
      )}
      {timeline.data && timeline.data.length > 0 && (
        <ul className="divide-y-0">
          {timeline.data.map((activity) => (
            <Entry
              key={activity.id}
              activity={activity}
              onEdit={() => setEditing(activity)}
              onDelete={() => setDeleting(activity)}
            />
          ))}
        </ul>
      )}

      {logging && <ActivityForm open onOpenChange={setLogging} owner={owner} />}
      {editing && (
        <ActivityForm
          key={editing.id}
          open
          onOpenChange={(open) => !open && setEditing(null)}
          owner={owner}
          activity={editing}
        />
      )}
      <DeleteActivity activity={deleting} onClose={() => setDeleting(null)} />
    </Panel>
  );
}
