import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type Schemas } from './client';

export type Activity = Schemas['ActivityListItem'];
export type ActivityCreate = Schemas['ActivityCreate'];
export type ActivityUpdate = Schemas['ActivityUpdate'];

/** Who a timeline belongs to. A contact's timeline also holds the entries of the deals they are main contact on. */
export type TimelineOwner = { contactId: number } | { dealId: number };

export function timelinePath(owner: TimelineOwner): string {
  return 'contactId' in owner ? `/activities?contact_id=${owner.contactId}` : `/activities?deal_id=${owner.dealId}`;
}

export const useTimeline = (owner: TimelineOwner) =>
  useQuery({ queryKey: ['activities', owner], queryFn: () => api.get<Activity[]>(timelinePath(owner)) });

export const useLogActivity = () =>
  useMutation({ mutationFn: (input: ActivityCreate) => api.post<Activity>('/activities', input) });

export const useEditActivity = (id: number) =>
  useMutation({ mutationFn: (changes: ActivityUpdate) => api.patch<Activity>(`/activities/${id}`, changes) });

export const useDeleteActivity = (id: number) => useMutation({ mutationFn: () => api.delete(`/activities/${id}`) });
