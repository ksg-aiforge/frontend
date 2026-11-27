import { useQuery } from '@tanstack/react-query';
import { api, isMockApi, type ListQuery } from '@/api';
import { useNow } from './useNow';

export function useTenders(q: ListQuery, enabled = true) {
  const now = useNow();
  return useQuery({
    // Live server answers do not depend on the client clock, so the minute tick must not refetch.
    queryKey: ['tenders', q, isMockApi ? now.getTime() : 'live'],
    queryFn: () => api.listTenders({ ...q, now }),
    keepPreviousData: isMockApi,
    ...(isMockApi ? {} : { retry: false }),
    enabled,
  });
}
