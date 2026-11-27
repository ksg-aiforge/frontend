import type { TenderStatus } from '@/model/tender';

/**
 * Manual status transitions (reference rule for the backend, see docs/data-contract.md).
 *
 * - `processing` is system-set only: it is never offered in the dropdown and has no manual way out (the system
 *   moves a tender to `new` when the LLM analysis and the КП generation are done).
 * - `won` and `lost` are final outcomes: terminal.
 * - `excluded` (a human decided the tender does not meet the selection criteria) and `declined` (something is wrong
 *   with the tender) are reversible: a human who changes their mind returns the tender to `new`.
 */
const FORWARD: Record<TenderStatus, TenderStatus[]> = {
  processing: [],
  new: ['quote_ready', 'excluded', 'declined'],
  excluded: ['new'],
  quote_ready: ['submitted', 'excluded', 'declined'],
  submitted: ['won', 'lost', 'declined'],
  won: [],
  lost: [],
  declined: ['new'],
};

/** Statuses only the system sets; a human never picks them. */
export const SYSTEM_STATUSES: readonly TenderStatus[] = ['processing'];

export function allowedNextStatuses(s: TenderStatus): TenderStatus[] {
  return [...FORWARD[s]];
}

export function nextStatusOnDecision(
  s: TenderStatus,
  d: 'go' | 'no' | 'later',
  hasQuoteDraft: boolean,
): TenderStatus {
  if (d === 'no') return s === 'new' || s === 'quote_ready' || s === 'submitted' ? 'declined' : s;
  if (d === 'later') return s;
  if (s === 'new') return hasQuoteDraft ? 'quote_ready' : 'new';
  return s;
}

/** Options of the status dropdown: the current status first, then the allowed transitions. */
export function statusOptions(current: TenderStatus): TenderStatus[] {
  return [current, ...allowedNextStatuses(current)];
}

/** Final statuses: shown read-only (no status dropdown). */
export function isTerminalStatus(s: TenderStatus): boolean {
  return s === 'won' || s === 'lost';
}

/** True when a human can change the status at all (not final, not system-set). */
export function isStatusEditable(s: TenderStatus): boolean {
  return allowedNextStatuses(s).length > 0;
}
