import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api, DEFAULT_NOW } from '@/api';
import { allowedNextStatuses } from '@/domain/status';
import { useNow } from './useNow';
import { useTenders } from './useTenders';
import { useAddComment, useDecision, useResetDemo, useStatus, useTender } from './useTender';

const q = { filters: {}, sort: null, page: 1, pageSize: 1000 };

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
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

  it('stays DEFAULT_NOW without ?now=', async () => {
    const { result } = renderHook(() => useNow());
    await act(async () => {});
    expect(result.current.getTime()).toBe(DEFAULT_NOW.getTime());
  });
});

describe('query hooks', () => {
  it('useTenders resolves to fixtures', async () => {
    const { wrapper } = setup();
    const { result } = renderHook(() => useTenders(q), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const direct = await api.listTenders(q);
    expect(result.current.data?.total).toBe(direct.total);
    expect(result.current.data!.total).toBeGreaterThan(0);
  });

  it('useTenders refetches when ?now= changes the clock', async () => {
    window.history.pushState({}, '', '/?now=2026-12-20T09:00:00%2B03:00');
    const { wrapper, client } = setup();
    const { result } = renderHook(() => useTenders(q), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    await waitFor(() => {
      const keys = client.getQueryCache().getAll().map((x) => JSON.stringify(x.queryKey));
      expect(keys.some((k) => k.includes(new Date('2026-12-20T09:00:00+03:00').getTime().toString()))).toBe(true);
    });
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
    const next = allowedNextStatuses(result.current.card.data!.status)[0];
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
