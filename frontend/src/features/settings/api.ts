import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';

export type Settings = Schemas['SettingsOut'];
export type SettingsInput = Schemas['SettingsBody'];

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: () => api.get<Settings>('/settings') });

export const useSaveSettings = () =>
  useMutation({ mutationFn: (input: SettingsInput) => api.put<Settings>('/settings', input) });
