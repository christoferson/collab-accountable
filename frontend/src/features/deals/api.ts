import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';
import { useDealList } from '../../api/lookups';

export type Deal = Schemas['DealListItem'];
export type DealDetail = Schemas['DealDetail'];
export type DealCreate = Schemas['DealCreate'];
export type DealUpdate = Schemas['DealUpdate'];

export const useDeals = useDealList;

/** Pass enabled=false once the record is deleted, so the page does not ask for it again while it closes. */
export const useDeal = (id: number, enabled = true) =>
  useQuery({ enabled, queryKey: ['deals', id], queryFn: () => api.get<DealDetail>(`/deals/${id}`) });

export const useSaveDeal = (id?: number) =>
  useMutation({
    mutationFn: (input: DealCreate | DealUpdate) =>
      id === undefined ? api.post('/deals', input) : api.patch(`/deals/${id}`, input),
  });
