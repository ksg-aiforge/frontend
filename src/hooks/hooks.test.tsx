import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api, DEFAULT_NOW } from '@/api';
import { observeServerNow, resetServerClock } from '@/api/clock';
import { allowedNextStatuses } from '@/domain/status';
import { useNow } from './useNow';
import { flattenTenderPages, useTenders } from './useTenders';
import { useAddComment, useDecision, useResetDemo, useStatus, useTender } from './useTender';

const q = { filters: {}, sort: null, page: 1, pageSize: 1000 };

function setup(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(async () => {
  window.history.pushState({}, '', '/');
  await api.resetDemo();
});

describe('useNow', () => {
  it('returns DEFAULT_NOW first, the ?now= date after an effect tick', async () => {
    window.history.pushState({}, '', '/?now=2026-12-05T10:00:00%2B03:00');
    const seen: Date[] = [];
    renderHook(() => {
      const n = useNow();
      seen.push(n);
      return n;
    });
    expect(seen[0].getTime()).toBe(DEFAULT_NOW.getTime());
    await waitFor(() =>
      expect(seen[seen.length - 1].getTime()).toBe(new Date('2026-12-05T10:00:00+03:00').getTime()),
    );
  });

  describe('live server clock', () => {
    afterEach(() => resetServerClock());

    it('follows the server time once an answer carried it; ?now= still wins', async () => {
      const { result } = renderHook(() => useNow());
      expect(result.current.getTime()).toBe(DEFAULT_NOW.getTime());
      act(() => {
        observeServerNow('2032-03-03T03:00:00Z');
      });
      await waitFor(() => expect(Math.abs(result.current.getTime() - Date.parse('2032-03-03T03:00:00Z'))).toBeLessThan(5000));
    });

    it('the ?now= override beats the server time', async () => {
      window.history.pushState({}, '', '/?now=2026-12-05T10:00:00%2B03:00');
      observeServerNow('2032-03-03T03:00:00Z');
      const { result } = renderHook(() => useNow());
      await waitFor(() => expect(result.current.getTime()).toBe(new Date('2026-12-05T10:00:00+03:00').getTime()));
    });
  });
});

describe('query hooks', () => {
  it('useTenders resolves to fixtures', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useTenders(q), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const direct = await api.listTenders(q);
    expect(flattenTenderPages(result.current.data!.pages)).toEqual(direct.items);
    expect(result.current.data!.pages[0].items.length).toBeGreaterThan(0);
  });

  it('mock reads preserve the QueryClient retry setting', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: 2 } } });
    const { wrapper } = setup(client);
    const { items } = await api.listTenders(q);
    const { result } = renderHook(
      () => ({ list: useTenders(q), detail: useTender(items[0].id) }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.list.isSuccess && result.current.detail.isSuccess).toBe(true));

    expect(client.getQueryCache().findAll({ queryKey: ['tenders'] })[0]?.options.retry).toBe(2);
    expect(client.getQueryCache().findAll({ queryKey: ['tender', items[0].id] })[0]?.options.retry).toBe(2);
  });


  it('after useDecision the card query shows the new decision', async () => {
    const { wrapper } = setup();
    const { items } = await api.listTenders(q);
    const id = items.find((t) => t.decision === null)!.id;
    const { result } = renderHook(() => ({ card: useTender(id), dec: useDecision() }), { wrapper });
    await waitFor(() => expect(result.current.card.data).toBeTruthy());
    expect(result.current.card.data!.decision).toBeNull();
    await act(async () => {
      await result.current.dec.mutateAsync({ id, value: 'go', reason: 'fits' });
    });
    await waitFor(() => expect(result.current.card.data!.decision?.value).toBe('go'));
  });

  it('useStatus and useAddComment update the card', async () => {
    const { wrapper } = setup();
    const { items } = await api.listTenders(q);
    const id = items[0].id;
    const { result } = renderHook(
      () => ({ card: useTender(id), st: useStatus(), cm: useAddComment() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.card.data).toBeTruthy());
    const before = result.current.card.data!.comments.length;
    await act(async () => {
      await result.current.cm.mutateAsync({ id, text: 'hello', author: 'me' });
    });
    await waitFor(() => expect(result.current.card.data!.comments.length).toBe(before + 1));
    const next = allowedNextStatuses(result.current.card.data!.status, false)[0];
    await act(async () => {
      await result.current.st.mutateAsync({ id, status: next });
    });
    await waitFor(() => expect(result.current.card.data!.status).toBe(next));
  });

  it('useResetDemo reverts changes and refreshes queries', async () => {
    const { wrapper } = setup();
    const { items } = await api.listTenders(q);
    const id = items.find((t) => t.decision === null)!.id;
    const { result } = renderHook(
      () => ({ card: useTender(id), dec: useDecision(), reset: useResetDemo() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.card.data).toBeTruthy());
    await act(async () => {
      await result.current.dec.mutateAsync({ id, value: 'no', reason: 'x' });
    });
    await waitFor(() => expect(result.current.card.data!.decision?.value).toBe('no'));
    await act(async () => {
      await result.current.reset.mutateAsync();
    });
    await waitFor(() => expect(result.current.card.data!.decision).toBeNull());
  });
});

describe('effective clock reaches the API', () => {
  const OVERRIDE = new Date('2026-12-20T09:00:00+03:00');
  const OVERRIDE_URL = '/?now=2026-12-20T09:00:00%2B03:00';
  afterEach(() => jest.restoreAllMocks());

  it('useTenders passes now to listTenders (default, then override after mount)', async () => {
    const spy = jest.spyOn(api, 'listTenders');
    window.history.pushState({}, '', OVERRIDE_URL);
    const { wrapper } = setup();
    const { result } = renderHook(() => useTenders(q), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await waitFor(() =>
      expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ now: OVERRIDE })),
    );
    expect(spy.mock.calls[0][0].now).toEqual(DEFAULT_NOW);
  });

  it('useTender passes now to getTender and keys the query by the clock', async () => {
    const spy = jest.spyOn(api, 'getTender');
    const { items } = await api.listTenders(q);
    const id = items[0].id;
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    // First mount: default clock.
    const first = renderHook(() => useTender(id), { wrapper });
    await waitFor(() => expect(first.result.current.data).toBeTruthy());
    expect(spy).toHaveBeenCalledWith(id, DEFAULT_NOW);
    first.unmount();
    const before = spy.mock.calls.length;
    // Second mount with another ?now=: same id, so only the clock can make it refetch.
    window.history.pushState({}, '', OVERRIDE_URL);
    const second = renderHook(() => useTender(id), { wrapper });
    await waitFor(() => expect(spy).toHaveBeenLastCalledWith(id, OVERRIDE));
    expect(spy.mock.calls.length).toBeGreaterThan(before);
    await waitFor(() => expect(second.result.current.data).toBeTruthy());
  });

  it('mutations pass the effective clock as the trailing argument', async () => {
    window.history.pushState({}, '', OVERRIDE_URL);
    const dec = jest.spyOn(api, 'setDecision');
    const st = jest.spyOn(api, 'setStatus');
    const cm = jest.spyOn(api, 'addComment');
    const { wrapper } = setup();
    const { items } = await api.listTenders(q);
    const id = items.find((t) => t.decision === null)!.id;
    const { result } = renderHook(
      () => ({ card: useTender(id), d: useDecision(), s: useStatus(), c: useAddComment(), now: useNow() }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.now).toEqual(OVERRIDE));
    await waitFor(() => expect(result.current.card.data).toBeTruthy());
    await act(async () => {
      await result.current.d.mutateAsync({ id, value: 'go', reason: 'r' });
    });
    expect(dec).toHaveBeenCalledWith(id, 'go', 'r', OVERRIDE);
    await act(async () => {
      await result.current.c.mutateAsync({ id, text: 't', author: 'a' });
    });
    expect(cm).toHaveBeenCalledWith(id, 't', 'a', OVERRIDE);
    // Read fresh: the decision may move the status, and the cached card can lag behind.
    const next = allowedNextStatuses((await api.getTender(id, OVERRIDE))!.status, false)[0];
    await act(async () => {
      await result.current.s.mutateAsync({ id, status: next });
    });
    expect(st).toHaveBeenCalledWith(id, next, expect.anything(), OVERRIDE);
  });
});
