import { useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';

export type Dashboard = Schemas['Dashboard'];
export type FollowUp = Schemas['ActivityListItem'];

/** Every figure comes from the backend, so the numbers can be tested against known data. */
export const useDashboard = () =>
  useQuery({ queryKey: ['dashboard'], queryFn: () => api.get<Dashboard>('/dashboard') });
