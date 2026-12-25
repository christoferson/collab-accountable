import { X } from 'lucide-react';
import { useState } from 'react';
import { ApiError } from '../../api/client';
import { PageHeader } from '../../components/Panel';
import { ErrorState, LoadingState } from '../../components/States';
import { todayIso } from '../../utils/dates';
import type { StageKey } from '../../utils/stages';
import { useDealList } from '../../api/lookups';
import { DealForm } from '../deals/DealForm';
import { useMoveDeal } from './api';
import { Board } from './Board';

export function PipelinePage() {
  const deals = useDealList();
  const { move, error, clearError } = useMoveDeal();
  const [adding, setAdding] = useState<StageKey | null>(null);

  return (
    <>
      <PageHeader title="Pipeline" action={<p className="text-ink-2">Drag a card to change its stage</p>} />
      {error && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-4 rounded-panel bg-raspberry px-5 py-3 font-semibold text-white"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={clearError}
            aria-label="Dismiss"
            className="grid size-6 shrink-0 place-items-center rounded-full hover:bg-white/20"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      {deals.isPending && <LoadingState label="Loading the pipeline" />}
      {deals.isError && (
        <ErrorState
          message={deals.error instanceof ApiError ? deals.error.message : 'Could not load the pipeline.'}
          onRetry={() => void deals.refetch()}
        />
      )}
      {deals.data && <Board deals={deals.data} today={todayIso()} onMove={move} onAdd={setAdding} />}
      {adding && <DealForm open onOpenChange={(open) => !open && setAdding(null)} fixedStage={adding} />}
    </>
  );
}
