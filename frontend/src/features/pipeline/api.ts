import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ApiError, type Schemas } from '../../api/client';
import { applyMove } from '../../utils/board';
import { todayIso } from '../../utils/dates';
import type { StageKey } from '../../utils/stages';

export type Deal = Schemas['DealListItem'];

/**
 * Moves a card. The cached deals change at once, so the card and every total move before the server replies.
 * If the server refuses, the cache goes back to what it was and `error` says what happened.
 */
export function useMoveDeal() {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string>();

  const mutation = useMutation({
    mutationFn: ({ dealId, stage, index }: { dealId: number; stage: StageKey; index: number }) =>
      api.post(`/deals/${dealId}/move`, { stage, index }),
  });

  function move(deal: Deal, stage: StageKey, index: number) {
    setError(undefined);
    void queryClient.cancelQueries({ queryKey: ['deals'] });
    const before = queryClient.getQueryData<Deal[]>(['deals']);
    if (before) queryClient.setQueryData<Deal[]>(['deals'], applyMove(before, deal.id, stage, index, todayIso()));

    mutation.mutate(
      { dealId: deal.id, stage, index },
      {
        onError: (failure) => {
          if (before) queryClient.setQueryData<Deal[]>(['deals'], before);
          const reason = failure instanceof ApiError ? failure.message : 'Something went wrong.';
          setError(`Could not move ${deal.name}. It has been put back. ${reason}`);
        },
      },
    );
  }

  return { move, error, clearError: () => setError(undefined) };
}
