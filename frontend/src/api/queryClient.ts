import { MutationCache, QueryClient } from '@tanstack/react-query';

/**
 * One cache for the whole app. After any change finishes, every query is refetched, so a deal move can never
 * leave an organization count, a timeline or the dashboard out of date. With tens of records that is cheap.
 */
export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: false, refetchOnWindowFocus: false } },
    mutationCache: new MutationCache({
      onSettled: () => {
        void client.invalidateQueries();
      },
    }),
  });
  return client;
}
