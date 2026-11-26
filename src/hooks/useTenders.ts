import { useQuery } from '@tanstack/react-query';
import { api, type ListQuery } from '@/api';
import { useNow } from './useNow';

export function useTenders(q: ListQuery, enabled = true) {
  const now = useNow();
  return useQuery({
    queryKey: ['tenders', q, now.getTime()],
    queryFn: () => api.listTenders({ ...q, now }),
    keepPreviousData: true,
    enabled,
  });
}
