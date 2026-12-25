import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';
import { useContactList } from '../../api/lookups';

export type Contact = Schemas['ContactListItem'];
export type ContactDetail = Schemas['ContactDetail'];
export type ContactInput = Schemas['ContactCreate'];

export const useContacts = useContactList;

/** Pass enabled=false once the record is deleted, so the page does not ask for it again while it closes. */
export const useContact = (id: number, enabled = true) =>
  useQuery({ enabled, queryKey: ['contacts', id], queryFn: () => api.get<ContactDetail>(`/contacts/${id}`) });

export const useSaveContact = (id?: number) =>
  useMutation({
    mutationFn: (input: ContactInput) =>
      id === undefined ? api.post('/contacts', input) : api.patch(`/contacts/${id}`, input),
  });
