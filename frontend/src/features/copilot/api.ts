import { useMutation, useQuery } from '@tanstack/react-query';
import { api, type Schemas } from '../../api/client';

export type Message = Schemas['CopilotMessage'];
export type Card = Schemas['Card'];
export type Reply = Schemas['CopilotReply'];
export type Request = Schemas['CopilotRequest'];

/** Whether the Copilot can be used, and if not, why. Asked only once the panel is open. */
export const useStatus = (enabled: boolean) =>
  useQuery({ queryKey: ['copilot'], queryFn: () => api.get<Schemas['CopilotStatus']>('/copilot'), enabled });

/** A mutation, so that every screen is refetched after it, as after any change. */
export const useSend = () =>
  useMutation({ mutationFn: (body: Partial<Request>) => api.post<Reply>('/copilot/messages', body) });
