import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { mskDateKey } from '@/domain/format';
import { isProposalComplete, STANDARD_VAT_RATE } from '@/domain/proposal';
import { useNow } from '@/hooks/useNow';
import type {
  ProposalDraft,
  ProposalRow,
  SavedProposal,
  TenderDetail,
} from '@/model/tender';
import { useUnsavedGuard } from './useUnsavedGuard';
import { MutationUnconfirmedError } from '@/api/hybrid/rest';
import type { Proposal } from '@/model/tender';

export type ProposalState = 'clean' | 'dirty' | 'generating' | 'saved';

/** How long the «Генерируем коммерческое предложение» preloader shows at least. */
export const GENERATE_DELAY_MS = 1200;

export interface UseProposalDraftOptions {
  /** Minimal duration of the generating state; tests pass 0. */
  generateDelayMs?: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Calendar day (YYYY-MM-DD) in Moscow time on the effective (demo) clock. */
export const todayMsk = (now: Date): string => mskDateKey(now);

/** Delivery date: today (Moscow, demo clock) plus the tender's delivery term; null when the term is unknown. */
export function deliveryDateFromTender(
  tender: Pick<TenderDetail, 'requiredDeliveryDays'>,
  now: Date,
): string | null {
  const days = tender.requiredDeliveryDays;
  if (days === null || !Number.isFinite(days) || days < 0) return null;
  const [y, m, d] = todayMsk(now).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** Same rows, in order. */
export const sameRows = (a: ProposalDraft, b: ProposalDraft): boolean =>
  a.rows.length === b.rows.length &&
  a.rows.every((r, i) => {
    const o = b.rows[i];
    return (
      r.id === o.id &&
      r.sku === o.sku &&
      r.name === o.name &&
      r.qty === o.qty &&
      r.priceRub === o.priceRub &&
      r.vatRate === o.vatRate
    );
  });

/** Same rows (in order), payment and dates; `savedAt` is not compared. */
export const sameDraft = (a: ProposalDraft, b: ProposalDraft): boolean =>
  a.payment === b.payment && a.deliveryDate === b.deliveryDate && a.validUntil === b.validUntil && sameRows(a, b);

export function useProposalDraft(tender: TenderDetail, options: UseProposalDraftOptions = {}) {
  const delay = options.generateDelayMs ?? GENERATE_DELAY_MS;
  const qc = useQueryClient();
  const now = useNow();
  const { system, saved: initialSaved } = tender.proposal;

  const systemDraft = useCallback(
    (): ProposalDraft => ({
      ...system,
      deliveryDate: system.deliveryDate ?? deliveryDateFromTender(tender, now),
    }),
    [system, tender, now],
  );

  const [draft, setDraft] = useState<ProposalDraft>(() => initialSaved ?? systemDraft());
  const [saved, setSaved] = useState<SavedProposal | null>(initialSaved);
  const [state, setState] = useState<ProposalState>(initialSaved ? 'saved' : 'clean');
  const [error, setError] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<(() => Promise<void>) | null>(null);

  // Another card: start over from its data.
  const tenderId = useRef(tender.id);
  useEffect(() => {
    if (tenderId.current === tender.id) return;
    tenderId.current = tender.id;
    setDraft(tender.proposal.saved ?? systemDraft());
    setSaved(tender.proposal.saved);
    setState(tender.proposal.saved ? 'saved' : 'clean');
    setError(null);
    setRetryAction(null);
  }, [tender, systemDraft]);

  // The `?now=` clock arrives after mount: an untouched draft follows it.
  const lastNow = useRef(now.getTime());
  useEffect(() => {
    if (lastNow.current === now.getTime()) return;
    lastNow.current = now.getTime();
    if (stateRef.current === 'clean') setDraft(systemDraft());
  }, [now, systemDraft]);

  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const rowSeq = useRef(0);
  const stateRef = useRef(state);
  stateRef.current = state;

  /** Any edit: ignored while generating; otherwise the draft changes and the state becomes dirty. */
  const edit = useCallback((fn: (d: ProposalDraft) => ProposalDraft) => {
    if (stateRef.current === 'generating') return;
    setDraft(fn);
    setState('dirty');
    setError(null);
    setRetryAction(null);
  }, []);

  const setRows = useCallback((rows: ProposalRow[]) => edit((d) => ({ ...d, rows })), [edit]);
  const updateRow = useCallback(
    (id: string, patch: Partial<Omit<ProposalRow, 'id'>>) =>
      edit((d) => ({ ...d, rows: d.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) })),
    [edit],
  );
  const addRow = useCallback(
    () =>
      edit((d) => {
        rowSeq.current += 1;
        const row: ProposalRow = {
          id: `${tender.id}-new-${rowSeq.current}-${Date.now().toString(36)}`,
          sku: '',
          name: '',
          qty: 1,
          priceRub: 0,
          vatRate: STANDARD_VAT_RATE,
        };
        return { ...d, rows: [...d.rows, row] };
      }),
    [edit, tender.id],
  );
  const removeRow = useCallback(
    (id: string) => edit((d) => ({ ...d, rows: d.rows.filter((r) => r.id !== id) })),
    [edit],
  );
  const moveRow = useCallback(
    (from: number, to: number) =>
      edit((d) => {
        if (from === to || from < 0 || to < 0 || from >= d.rows.length || to >= d.rows.length) return d;
        const rows = d.rows.slice();
        rows.splice(to, 0, rows.splice(from, 1)[0]);
        return { ...d, rows };
      }),
    [edit],
  );
  const setPayment = useCallback(
    (payment: ProposalDraft['payment']) => edit((d) => ({ ...d, payment })),
    [edit],
  );
  const setDeliveryDate = useCallback(
    (deliveryDate: string | null) => edit((d) => ({ ...d, deliveryDate })),
    [edit],
  );
  const setValidUntil = useCallback(
    (validUntil: string | null) => edit((d) => ({ ...d, validUntil })),
    [edit],
  );

  /**
   * «Обновить»: back to what the system proposed. Client only, no API call. The КП is dirty only when
   * the result differs from what is stored (the saved version, or the system proposal itself).
   */
  const reset = useCallback(() => {
    if (stateRef.current === 'generating') return;
    // The terms the manager entered stay unless the system proposal supplies its own: the system never proposes a
    // validity date, so «Обновить» must not wipe it (a saved КП would become unsaveable).
    const sys = systemDraft();
    const next: ProposalDraft = {
      ...sys,
      payment: sys.payment ?? draft.payment,
      deliveryDate: sys.deliveryDate ?? draft.deliveryDate,
      validUntil: sys.validUntil ?? draft.validUntil,
    };
    setDraft(next);
    setState(!saved ? 'clean' : sameDraft(next, saved) ? 'saved' : 'dirty');
    setError(null);
    setRetryAction(null);
  }, [systemDraft, saved, draft]);

  /** The rows differ from what the system proposes: «Обновить» gets its dot. The terms are not compared: the system proposes no validity date. */
  const differsFromSystem = !sameRows(draft, systemDraft());

  const canSave = (state === 'clean' || state === 'dirty') && isProposalComplete(draft);

  const acceptSaved = useCallback((result: Proposal) => {
    if (!mounted.current) return;
    setSaved(result.saved);
    setState('saved');
    setError(null);
    setRetryAction(null);
    void qc.invalidateQueries({ queryKey: ['tender', tender.id] });
    void qc.invalidateQueries({ queryKey: ['tenders'] });
  }, [qc, tender.id]);

  const failSave = (failure: unknown) => {
    if (!mounted.current) return;
    setState('dirty');
    setError(failure instanceof Error ? failure.message : String(failure));
    if (failure instanceof MutationUnconfirmedError) {
      const retry = async () => {
        setState('generating');
        setError(null);
        try {
          acceptSaved((await failure.retry()) as Proposal);
        } catch (next) {
          failSave(next);
        }
      };
      setRetryAction(() => retry);
    } else {
      setRetryAction(null);
    }
  };

  const save = useCallback(async () => {
    if (!canSave) return;
    setState('generating');
    setError(null);
    try {
      const [result] = await Promise.all([api.saveProposal(tender.id, draft, now), sleep(delay)]);
      acceptSaved(result);
    } catch (e) {
      failSave(e);
    }
  }, [canSave, tender.id, draft, now, delay, acceptSaved]);

  const retryCheck = useCallback(async () => {
    await retryAction?.();
  }, [retryAction]);

  useUnsavedGuard(state === 'dirty' || state === 'generating');

  return {
    tender,
    draft,
    state,
    error,
    canRetryCheck: retryAction !== null,
    retryCheck,
    canSave,
    differsFromSystem,
    save,
    reset,
    saved,
    today: todayMsk(now),
    setRows,
    updateRow,
    addRow,
    removeRow,
    moveRow,
    setPayment,
    setDeliveryDate,
    setValidUntil,
  };
}

export type ProposalController = ReturnType<typeof useProposalDraft>;
