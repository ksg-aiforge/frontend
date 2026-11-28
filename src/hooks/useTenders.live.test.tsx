import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api';
import { useTender } from './useTender';
import { flattenTenderPages, useTenderCount, useTenders } from './useTenders';

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  isMockApi: false,
}));

const query = { filters: {}, sort: null, page: 1, pageSize: 1 } as const;

function setup() {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

it('disables automatic retries for both live tender reads', async () => {
  const { client, wrapper } = setup();
  const { result } = renderHook(
    () => ({ list: useTenders(query), detail: useTender('tnd-10') }),
    { wrapper },
  );
  await waitFor(() => expect(result.current.list.isSuccess && result.current.detail.isSuccess).toBe(true));

  const list = client.getQueryCache().findAll({ queryKey: ['tenders'] })[0];
  const detail = client.getQueryCache().find({ queryKey: ['tender', 'tnd-10', 'live'] });
  const listOptions = list?.options as typeof list.options & {
    staleTime?: number;
    refetchOnWindowFocus?: boolean;
  };
  expect(listOptions.retry).toBe(false);
  expect(listOptions.staleTime).toBe(Infinity);
  expect(listOptions.refetchOnWindowFocus).toBe(false);
  expect(detail?.options.retry).toBe(false);
});

it('loads the next live page by token', async () => {
  const base = await api.listTenders({ ...query, pageSize: 2 });
  const pageOne = { ...base, items: base.items.slice(0, 1), nextPageToken: 'next-page' };
  const pageTwo = {
    ...base,
    items: [{ ...base.items[0], id: `${base.items[0].id}-next` }],
    nextPageToken: undefined,
  };
  const spy = jest.spyOn(api, 'listTenders').mockImplementation((request) =>
    Promise.resolve(request.pageToken === 'next-page' ? pageTwo : pageOne),
  );
  const { wrapper } = setup();
  const { result } = renderHook(() => useTenders(query), { wrapper });
  await waitFor(() => expect(result.current.data?.pages).toHaveLength(1));

  await act(async () => result.current.fetchNextPage());

  expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, pageToken: 'next-page' }));
  await waitFor(() => expect(result.current.data?.pages).toEqual([pageOne, pageTwo]));
  spy.mockRestore();
});

it('flattens overlapping pages without duplicate tenders', async () => {
  const page = await api.listTenders({ ...query, pageSize: 2 });
  expect(flattenTenderPages([
    { ...page, items: [page.items[0]] },
    { ...page, items: [page.items[0]] },
  ]).map((item) => item.id)).toEqual([page.items[0].id]);
});

it('stops when a server repeats the same next-page token', async () => {
  const base = await api.listTenders(query);
  const spy = jest.spyOn(api, 'listTenders').mockResolvedValue({ ...base, nextPageToken: 'same-token' });
  const { wrapper } = setup();
  const { result } = renderHook(() => useTenders(query), { wrapper });
  await waitFor(() => expect(result.current.hasNextPage).toBe(true));

  await act(async () => result.current.fetchNextPage());

  await waitFor(() => expect(result.current.hasNextPage).toBe(false));
  expect(spy).toHaveBeenCalledTimes(2);
  spy.mockRestore();
});

it('reuses cached pages on remount and refetches after explicit invalidation', async () => {
  const page = await api.listTenders(query);
  const spy = jest.spyOn(api, 'listTenders').mockResolvedValue(page);
  const { client, wrapper } = setup();
  const first = renderHook(() => useTenders(query), { wrapper });
  await waitFor(() => expect(first.result.current.isSuccess).toBe(true));
  first.unmount();

  const cached = renderHook(() => useTenders(query), { wrapper });
  await waitFor(() => expect(cached.result.current.data?.pages).toHaveLength(1));
  expect(spy).toHaveBeenCalledTimes(1);
  cached.unmount();

  await client.invalidateQueries({ queryKey: ['tenders'] });
  const invalidated = renderHook(() => useTenders(query), { wrapper });
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
  invalidated.unmount();
  spy.mockRestore();
});

it('revalidates a cached live count when the same filters are mounted again', async () => {
  const spy = jest.spyOn(api, 'countTenders').mockResolvedValue(137);
  const { wrapper } = setup();
  const first = renderHook(() => useTenderCount({}), { wrapper });
  await waitFor(() => expect(first.result.current.data).toBe(137));
  first.unmount();

  const second = renderHook(() => useTenderCount({}), { wrapper });
  await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
  second.unmount();
  spy.mockRestore();
});
