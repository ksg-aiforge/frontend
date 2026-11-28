import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api, isMockApi, type ListQuery, type ListResult } from '@/api';
import type { Filters } from '@/domain/filters';
import type { TenderSummary } from '@/model/tender';
import { useNow } from './useNow';

export function flattenTenderPages(pages: ListResult[]): TenderSummary[] {
  const rows = new Map<string, TenderSummary>();
  for (const page of pages) {
    for (const item of page.items) {
      if (!rows.has(item.id)) rows.set(item.id, item);
    }
  }
  return [...rows.values()];
}

export function useTenderCount(filters: Filters, enabled = true) {
  const now = useNow();
  return useQuery({
    queryKey: ['tenders', 'count', filters, isMockApi ? now.getTime() : 'live'],
    queryFn: () => api.countTenders(filters, now),
    refetchOnWindowFocus: false,
    ...(isMockApi ? {} : { retry: false }),
    enabled,
  });
}

export function useTenders(q: ListQuery, enabled = true) {
  const now = useNow();
  const query = { filters: q.filters, sort: q.sort, pageSize: q.pageSize };
  return useInfiniteQuery({
    // Live server answers do not depend on the client clock, so the minute tick must not refetch.
    queryKey: ['tenders', query, isMockApi ? now.getTime() : 'live'],
    queryFn: ({ pageParam }) => api.listTenders({ ...q, page: 1, pageToken: pageParam, now }),
    getNextPageParam: (lastPage, pages) => {
      const token = lastPage.nextPageToken;
      if (!token || pages.slice(0, -1).some((page) => page.nextPageToken === token)) return undefined;
      return token;
    },
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    ...(isMockApi ? {} : { retry: false }),
    enabled,
  });
}
