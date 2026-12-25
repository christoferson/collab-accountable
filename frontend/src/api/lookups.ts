import { useQuery } from '@tanstack/react-query';
import { api, type Schemas } from './client';

/**
 * The lists that more than one feature needs (a contact's organization choice, a deal's contact choice).
 * They share one cache entry per list, so they load once and every table and form sees the same data.
 */
export const useOrganizationList = () =>
  useQuery({
    queryKey: ['organizations'],
    queryFn: () => api.get<Schemas['OrganizationListItem'][]>('/organizations'),
  });

export const useContactList = () =>
  useQuery({ queryKey: ['contacts'], queryFn: () => api.get<Schemas['ContactListItem'][]>('/contacts') });

export const useDealList = () =>
  useQuery({ queryKey: ['deals'], queryFn: () => api.get<Schemas['DealListItem'][]>('/deals') });
