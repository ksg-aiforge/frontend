import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api';
import { useTender } from './useTender';
import { useTenders } from './useTenders';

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

  const list = client.getQueryCache().find({ queryKey: ['tenders', query, 'live'] });
  const detail = client.getQueryCache().find({ queryKey: ['tender', 'tnd-10', 'live'] });
  expect(list?.options.retry).toBe(false);
  expect(detail?.options.retry).toBe(false);
});

it('does not carry rows from a previous live page into a new page query', async () => {
  const pageOne = await api.listTenders(query);
  const pageTwo = await api.listTenders({ ...query, page: 2 });
  let resolvePageTwo!: (value: typeof pageTwo) => void;
  const pendingPageTwo = new Promise<typeof pageTwo>((resolve) => {
    resolvePageTwo = resolve;
  });
  const spy = jest.spyOn(api, 'listTenders').mockImplementation((request) =>
    request.page === 1 ? Promise.resolve(pageOne) : pendingPageTwo,
  );
  const { wrapper } = setup();
  const { result, rerender } = renderHook(
    ({ page }) => useTenders({ ...query, page }),
    { initialProps: { page: 1 }, wrapper },
  );
  await waitFor(() => expect(result.current.data?.items[0]?.id).toBe(pageOne.items[0].id));

  rerender({ page: 2 });

  expect(result.current.data).toBeUndefined();
  await act(async () => resolvePageTwo(pageTwo));
  await waitFor(() => expect(result.current.data?.items[0]?.id).toBe(pageTwo.items[0].id));
  spy.mockRestore();
});
