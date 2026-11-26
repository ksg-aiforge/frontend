import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import { useNow } from '@/hooks/useNow';

/** Comment list of one tender, oldest first. Key is under ['tender', id], so useAddComment refreshes it. */
export function useComments(id: string) {
  const now = useNow();
  return useQuery({
    queryKey: ['tender', id, 'comments', now.getTime()],
    queryFn: () => api.listComments(id, now),
  });
}
