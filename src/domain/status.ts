import type { TenderStatus } from '@/model/tender';

const FORWARD: Record<TenderStatus, TenderStatus[]> = {
  new: ['review'],
  review: ['quote_ready'],
  quote_ready: ['submitted'],
  submitted: ['won', 'lost'],
  won: [],
  lost: [],
  declined: [],
  archived: [],
};

export function allowedNextStatuses(s: TenderStatus): TenderStatus[] {
  const out = [...FORWARD[s]];
  for (const any of ['declined', 'archived'] as const) {
    if (any !== s) out.push(any);
  }
  return out;
}

export function nextStatusOnDecision(
  s: TenderStatus,
  d: 'go' | 'no' | 'later',
  hasQuoteDraft: boolean,
): TenderStatus {
  if (d === 'no') return s === 'won' || s === 'lost' || s === 'archived' ? s : 'declined';
  if (d === 'later') return s;
  if (s === 'new' || s === 'review') return hasQuoteDraft ? 'quote_ready' : 'review';
  return s;
}

/** Options of the status dropdown: the current status first, then the allowed transitions. */
export function statusOptions(current: TenderStatus): TenderStatus[] {
  return [current, ...allowedNextStatuses(current)];
}

/** Final statuses: the list shows them read-only (no status dropdown). */
export function isTerminalStatus(s: TenderStatus): boolean {
  return s === 'won' || s === 'lost' || s === 'archived';
}
