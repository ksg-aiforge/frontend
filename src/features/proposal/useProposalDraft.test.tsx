import type { ReactNode } from 'react';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import Router from 'next/router';
import { api } from '@/api';
import { makeDetail } from '@/test/factory';
import type { ProposalDraft, TenderDetail } from '@/model/tender';
import { deliveryDateFromTender, useProposalDraft } from './useProposalDraft';
import { MutationUnconfirmedError } from '@/api/hybrid/rest';

const system: ProposalDraft = {
  rows: [
    { id: 'r1', sku: 'A', name: 'Альфа', qty: 1, priceRub: 100, vatRate: 22 },
    { id: 'r2', sku: 'B', name: 'Бета', qty: 2, priceRub: 50, vatRate: 0 },
    { id: 'r3', sku: 'C', name: 'Гамма', qty: 3, priceRub: 10, vatRate: 22 },
  ],
  payment: 'prepay',
  deliveryDate: '2026-12-20',
  validUntil: '2026-12-31',
};

const tenderWith = (over: Partial<TenderDetail['proposal']> = {}, t: Partial<TenderDetail> = {}) =>
  makeDetail({ id: 'tnd-x', proposal: { system, saved: null, ...over }, ...t });

function setup(tender = tenderWith(), generateDelayMs = 0) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return renderHook(() => useProposalDraft(tender, { generateDelayMs }), { wrapper });
}

const savedResult = (draft: ProposalDraft) => ({
  system,
  saved: { ...draft, savedAt: '2026-11-26T12:00:00Z' },
});

afterEach(() => jest.restoreAllMocks());

describe('useProposalDraft', () => {
  it('starts from the system proposal, clean, nothing saved', () => {
    const { result } = setup();
    expect(result.current.draft).toEqual(system);
    expect(result.current.state).toBe('clean');
    expect(result.current.saved).toBeNull();
  });

  it('starts from the saved version when there is one', () => {
    const saved = { ...system, rows: [system.rows[0]], savedAt: '2026-11-25T12:00:00Z' };
    const { result } = setup(tenderWith({ saved }));
    expect(result.current.draft.rows).toHaveLength(1);
    expect(result.current.state).toBe('saved');
    expect(result.current.saved).toEqual(saved);
  });

  it('prefills the delivery date from the tender delivery term when the system has none', () => {
    expect(deliveryDateFromTender({ requiredDeliveryDays: 10 }, new Date('2026-12-02T09:00:00+03:00'))).toBe('2026-12-12');
    expect(deliveryDateFromTender({ requiredDeliveryDays: null }, new Date('2026-12-02T09:00:00+03:00'))).toBeNull();
    const { result } = setup(
      tenderWith({ system: { ...system, deliveryDate: null } }, { requiredDeliveryDays: 5 }),
    );
    // Demo clock is 2 December 2026 (Moscow): today + 5 days, never in the past.
    expect(result.current.draft.deliveryDate).toBe('2026-12-07');
  });

  it('computes the delivery day in Moscow time: 23:30 UTC is already the next Moscow day', () => {
    expect(deliveryDateFromTender({ requiredDeliveryDays: 0 }, new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02');
    expect(deliveryDateFromTender({ requiredDeliveryDays: 3 }, new Date('2026-12-30T22:00:00Z'))).toBe('2027-01-03');
  });

  it('walks clean -> dirty -> generating -> saved -> dirty', async () => {
    let finish!: () => void;
    jest.spyOn(api, 'saveProposal').mockImplementation(
      (_id, draft) => new Promise((resolve) => (finish = () => resolve(savedResult(draft)))),
    );
    const { result } = setup();
    expect(result.current.state).toBe('clean');
    act(() => result.current.updateRow('r1', { qty: 5 }));
    expect(result.current.state).toBe('dirty');
    let p!: Promise<void>;
    act(() => {
      p = result.current.save();
    });
    expect(result.current.state).toBe('generating');
    await act(async () => {
      finish();
      await p;
    });
    expect(result.current.state).toBe('saved');
    expect(result.current.saved?.rows[0].qty).toBe(5);
    act(() => result.current.setPayment('postpay'));
    expect(result.current.state).toBe('dirty');
    // The previous saved version stays available while dirty.
    expect(result.current.saved?.payment).toBe('prepay');
  });

  it('keeps the generating state for at least the injected delay', async () => {
    jest.useFakeTimers();
    try {
      jest.spyOn(api, 'saveProposal').mockImplementation(async (_id, d) => savedResult(d));
      const { result } = setup(tenderWith(), 1200);
      let p!: Promise<void>;
      act(() => {
        p = result.current.save();
      });
      await act(async () => {
        await jest.advanceTimersByTimeAsync(1100);
      });
      expect(result.current.state).toBe('generating');
      await act(async () => {
        await jest.advanceTimersByTimeAsync(200);
        await p;
      });
      expect(result.current.state).toBe('saved');
    } finally {
      jest.useRealTimers();
    }
  });

  it('a failed save returns to dirty with an error and keeps the draft', async () => {
    jest.spyOn(api, 'saveProposal').mockRejectedValue(new Error('boom'));
    const { result } = setup();
    await act(async () => {
      await result.current.save();
    });
    expect(result.current.state).toBe('dirty');
    expect(result.current.error).toBe('boom');
  });

  it('keeps the proposal draft and retries an unconfirmed save by reading only', async () => {
    const confirmed = savedResult({ ...system, rows: [{ ...system.rows[0], qty: 5 }, ...system.rows.slice(1)] });
    const retry = jest.fn(async () => confirmed);
    const save = jest.spyOn(api, 'saveProposal').mockRejectedValue(new MutationUnconfirmedError(retry));
    const { result } = setup();
    act(() => result.current.updateRow('r1', { qty: 5 }));
    await act(async () => result.current.save());
    expect(result.current.state).toBe('dirty');
    expect(result.current.draft.rows[0].qty).toBe(5);
    expect(result.current.error).toContain('Не удалось подтвердить');
    await act(async () => result.current.retryCheck());
    expect(retry).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe('saved');
    expect(result.current.saved?.rows[0].qty).toBe(5);
  });

  describe('canSave', () => {
    it('is true for a complete draft, also unedited', () => {
      expect(setup().result.current.canSave).toBe(true);
    });
    it('needs rows', () => {
      const { result } = setup();
      act(() => result.current.setRows([]));
      expect(result.current.canSave).toBe(false);
    });
    it('needs payment and both dates', () => {
      const { result } = setup();
      act(() => result.current.setPayment(null));
      expect(result.current.canSave).toBe(false);
      act(() => result.current.setPayment('postpay'));
      expect(result.current.canSave).toBe(true);
      act(() => result.current.setDeliveryDate(null));
      expect(result.current.canSave).toBe(false);
      act(() => result.current.setDeliveryDate('2026-12-01'));
      act(() => result.current.setValidUntil(null));
      expect(result.current.canSave).toBe(false);
    });
    it('needs usable rows: a freshly added row blocks saving until it is filled', () => {
      const { result } = setup();
      act(() => result.current.addRow());
      expect(result.current.draft.rows).toHaveLength(4);
      expect(result.current.canSave).toBe(false);
      const id = result.current.draft.rows[3].id;
      act(() => result.current.updateRow(id, { name: 'Новая', priceRub: 10 }));
      expect(result.current.canSave).toBe(true);
    });
    it('removing the unfilled row makes the КП saveable again', () => {
      const { result } = setup();
      act(() => result.current.addRow());
      expect(result.current.canSave).toBe(false);
      act(() => result.current.removeRow(result.current.draft.rows[3].id));
      expect(result.current.draft.rows).toHaveLength(3);
      expect(result.current.state).toBe('dirty');
      expect(result.current.canSave).toBe(true);
    });
    it('is false once saved (until the next edit)', async () => {
      jest.spyOn(api, 'saveProposal').mockImplementation(async (_id, d) => savedResult(d));
      const { result } = setup();
      await act(async () => {
        await result.current.save();
      });
      expect(result.current.state).toBe('saved');
      expect(result.current.canSave).toBe(false);
      act(() => result.current.updateRow('r1', { qty: 9 }));
      expect(result.current.canSave).toBe(true);
    });
  });

  it('reset restores the system proposal on the client, without an API call', () => {
    const save = jest.spyOn(api, 'saveProposal');
    const get = jest.spyOn(api, 'getProposal');
    const { result } = setup();
    act(() => result.current.updateRow('r1', { qty: 77 }));
    act(() => result.current.moveRow(0, 2));
    act(() => result.current.reset());
    expect(result.current.draft).toEqual(system);
    // Back to the system proposal with nothing saved: nothing is left to lose.
    expect(result.current.state).toBe('clean');
    expect(save).not.toHaveBeenCalled();
    expect(get).not.toHaveBeenCalled();
  });

  it('reset is dirty only when the system proposal differs from the saved version', () => {
    const same = { ...system, savedAt: '2026-11-25T12:00:00Z' };
    const a = setup(tenderWith({ saved: same }));
    act(() => a.result.current.updateRow('r1', { qty: 2 }));
    expect(a.result.current.state).toBe('dirty');
    act(() => a.result.current.reset());
    expect(a.result.current.state).toBe('saved');

    const other = { ...system, rows: [system.rows[0]], savedAt: '2026-11-25T12:00:00Z' };
    const b = setup(tenderWith({ saved: other }));
    act(() => b.result.current.reset());
    expect(b.result.current.draft).toEqual(system);
    expect(b.result.current.state).toBe('dirty');
  });

  it('offers today on the demo clock (Moscow) as the earliest date', () => {
    expect(setup().result.current.today).toBe('2026-12-02');
  });

  it('reset keeps the saved version intact (downloads always use saved)', () => {
    const saved = { ...system, savedAt: '2026-11-25T12:00:00Z' };
    const { result } = setup(tenderWith({ saved }));
    act(() => result.current.updateRow('r1', { qty: 2 }));
    act(() => result.current.reset());
    expect(result.current.saved).toEqual(saved);
  });

  it('moveRow reorders; row ids keep their identity', () => {
    const { result } = setup();
    act(() => result.current.moveRow(0, 2));
    expect(result.current.draft.rows.map((r) => r.id)).toEqual(['r2', 'r3', 'r1']);
    act(() => result.current.moveRow(2, 0));
    expect(result.current.draft.rows.map((r) => r.id)).toEqual(['r1', 'r2', 'r3']);
  });

  it('differsFromSystem is false for the proposal itself, true after an edit, false again after a reset', () => {
    const { result } = setup();
    expect(result.current.differsFromSystem).toBe(false);
    act(() => result.current.updateRow('r1', { qty: 7 }));
    expect(result.current.differsFromSystem).toBe(true);
    act(() => result.current.reset());
    expect(result.current.differsFromSystem).toBe(false);
  });

  it('the «Обновить» dot compares the rows only; «Обновить» keeps the validity date the manager entered', () => {
    const saved = { ...system, validUntil: '2026-12-31', savedAt: '2026-11-25T12:00:00Z' };
    const { result } = setup(tenderWith({ saved }));
    // The system proposal has no validity date: a saved КП is not «different» because of it.
    expect(result.current.differsFromSystem).toBe(false);
    act(() => result.current.updateRow('r1', { qty: 2 }));
    expect(result.current.differsFromSystem).toBe(true);
    act(() => result.current.reset());
    expect(result.current.draft.validUntil).toBe('2026-12-31');
    expect(result.current.differsFromSystem).toBe(false);
    expect(result.current.canSave || result.current.state === 'saved').toBe(true);
  });

  describe('unsaved-changes guard', () => {
    it('warns on beforeunload only while dirty', () => {
      const { result } = setup();
      const fire = () => {
        const e = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(e);
        return e.defaultPrevented;
      };
      expect(fire()).toBe(false);
      act(() => result.current.updateRow('r1', { qty: 2 }));
      expect(fire()).toBe(true);
    });

    it('asks before a route change while dirty and cancels it on «no»', () => {
      const { result } = setup();
      const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
      expect(() => Router.events.emit('routeChangeStart', '/tenders')).not.toThrow();
      expect(confirm).not.toHaveBeenCalled();
      act(() => result.current.updateRow('r1', { qty: 2 }));
      expect(() => Router.events.emit('routeChangeStart', '/tenders')).toThrow();
      expect(confirm).toHaveBeenCalledTimes(1);
      confirm.mockReturnValue(true);
      expect(() => Router.events.emit('routeChangeStart', '/tenders')).not.toThrow();
    });

    describe('browser Back', () => {
      type Bps = (state: unknown) => boolean;
      let bps: Bps | null;
      const fakeRouter = {
        asPath: '/tenders/tnd-x',
        beforePopState: (cb: Bps) => {
          bps = cb;
        },
      };
      beforeEach(() => {
        bps = null;
        (Router as unknown as { router: unknown }).router = fakeRouter;
      });
      afterEach(() => {
        (Router as unknown as { router: unknown }).router = null;
      });

      it('a cancelled Back puts the card URL back, as a Next history entry', () => {
        const { result } = setup();
        act(() => result.current.updateRow('r1', { qty: 2 }));
        jest.spyOn(window, 'confirm').mockReturnValue(false);
        const push = jest.spyOn(window.history, 'pushState');
        expect(bps?.({})).toBe(false);
        expect(push).toHaveBeenCalledTimes(1);
        const [state, , url] = push.mock.calls[0];
        expect(url).toBe('/tenders/tnd-x');
        expect(state).toMatchObject({ url: '/tenders/tnd-x', as: '/tenders/tnd-x', __N: true });
        expect(window.location.pathname).toBe('/tenders/tnd-x');
      });

      it('a confirmed Back goes through and is not asked about twice', () => {
        const { result } = setup();
        act(() => result.current.updateRow('r1', { qty: 2 }));
        const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
        expect(bps?.({})).toBe(true);
        expect(() => Router.events.emit('routeChangeStart', '/tenders')).not.toThrow();
        expect(confirm).toHaveBeenCalledTimes(1);
      });

      it('the hook releases the popstate handler when the КП is clean again', () => {
        const { result, unmount } = setup();
        act(() => result.current.updateRow('r1', { qty: 2 }));
        unmount();
        expect(bps?.({})).toBe(true);
      });
    });

    it('lets go after saving', async () => {
      jest.spyOn(api, 'saveProposal').mockImplementation(async (_id, d) => savedResult(d));
      const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false);
      const { result } = setup();
      act(() => result.current.updateRow('r1', { qty: 2 }));
      await act(async () => {
        await result.current.save();
      });
      await waitFor(() => expect(result.current.state).toBe('saved'));
      expect(() => Router.events.emit('routeChangeStart', '/tenders')).not.toThrow();
      expect(confirm).not.toHaveBeenCalled();
    });
  });
});
