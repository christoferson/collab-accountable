import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';
import { useOrganizationList } from '../../api/lookups';

export type Organization = Schemas['OrganizationListItem'];
export type OrganizationDetail = Schemas['OrganizationDetail'];
export type OrganizationInput = Schemas['OrganizationCreate'];

export const useOrganizations = useOrganizationList;

export const useOrganization = (id: number) =>
  useQuery({ queryKey: ['organizations', id], queryFn: () => api.get<OrganizationDetail>(`/organizations/${id}`) });

export const useSaveOrganization = (id?: number) =>
  useMutation({
    mutationFn: (input: OrganizationInput) =>
      id === undefined ? api.post('/organizations', input) : api.patch(`/organizations/${id}`, input),
  });
