import { Inbox, Loader2, TriangleAlert } from 'lucide-react';
import type { ReactNode } from 'react';

const box = 'flex flex-col items-center justify-center gap-3 px-6 py-14 text-center';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <div className={box} role="status">
      <Loader2 className="size-7 animate-spin text-cerulean" aria-hidden />
      <p className="text-ink-2">{label}</p>
    </div>
  );
}

/** Shown when there is nothing to list yet. Say what is missing and how to add it. */
export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className={box}>
      <Inbox className="size-7 text-ink-2" aria-hidden />
      <p className="text-ink-2">{message}</p>
      {action}
    </div>
  );
}

/** Says what went wrong and offers a way on: a retry, or whatever `retryLabel` says. */
export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Try again',
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className={box} role="alert">
      <TriangleAlert className="size-7 text-danger-text" aria-hidden />
      <p className="font-semibold text-danger-text">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={buttonClass('secondary')}>
          {retryLabel}
        </button>
      )}
    </div>
  );
}

export function buttonClass(kind: 'primary' | 'secondary' | 'danger'): string {
  const base =
    'inline-flex h-10 items-center justify-center gap-2 rounded-control px-4 font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cerulean disabled:opacity-60';
  if (kind === 'primary') return `${base} bg-sea-green text-midnight hover:brightness-95`;
  if (kind === 'danger') return `${base} bg-raspberry font-bold text-white hover:brightness-95`;
  return `${base} bg-panel text-ink hover:bg-hover`;
}
