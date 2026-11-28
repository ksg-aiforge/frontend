// Reference rules for the backend (see docs/data-contract.md); the UI only displays results of these in mock mode.
import type { Source, TenderStatus, TenderSummary, Vendor } from '@/model/tender';

export type Filters = {
  text?: string;
  source?: Source[];
  status?: TenderStatus[];
  deadlineFrom?: string;
  deadlineTo?: string;
  nmcMin?: number;
  nmcMax?: number;
  vendor?: Vendor[];
  /** Show archived tenders too (`archived` = true); by default they are hidden. */
  includeArchived?: boolean;
  includeUnmatchedProducts?: boolean;
  includeUnconfirmedSoftware?: boolean;
  /** Scores to keep; `'none'` keeps tenders without a score (not admitted). */
  score?: (0 | 1 | 2 | 3 | 4 | 5 | 'none')[];
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

// Date-only values are Moscow calendar dates; `to` is inclusive to the end of that day.
function boundMs(v: string, edge: 'from' | 'to'): number {
  if (!DATE_ONLY.test(v)) return new Date(v).getTime();
  return edge === 'from'
    ? new Date(`${v}T00:00:00+03:00`).getTime()
    : new Date(`${v}T23:59:59.999+03:00`).getTime();
}

const time = (iso: string) => new Date(iso).getTime();
const hasItems = <T>(a?: T[]): a is T[] => !!a && a.length > 0;

export function applyFilters(ts: TenderSummary[], f: Filters): TenderSummary[] {
  const text = f.text?.trim().toLowerCase();
  return ts.filter((t) => {
    if (text) {
      const hay = [t.title, t.customer.name, ...t.listings.map((l) => l.number)]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(text)) return false;
    }
    if (hasItems(f.source) && !t.listings.some((l) => f.source!.includes(l.source))) return false;
    if (hasItems(f.status) && !f.status.includes(t.status)) return false;
    if (t.archived && !f.includeArchived) return false;
    if (t.productState === 'not_found' && !f.includeUnmatchedProducts) return false;
    if (f.deadlineFrom && time(t.deadlineAt) < boundMs(f.deadlineFrom, 'from')) return false;
    if (f.deadlineTo && time(t.deadlineAt) > boundMs(f.deadlineTo, 'to')) return false;
    if (f.nmcMin !== undefined && (t.nmc.amountRub === null || t.nmc.amountRub < f.nmcMin)) {
      return false;
    }
    if (f.nmcMax !== undefined && (t.nmc.amountRub === null || t.nmc.amountRub > f.nmcMax)) {
      return false;
    }
    if (hasItems(f.vendor) && !t.vendors.some((v) => f.vendor!.includes(v))) return false;
    if (hasItems(f.score) && !f.score.includes(t.score ?? 'none')) return false;
    return true;
  });
}
