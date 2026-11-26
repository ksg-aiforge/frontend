import type { Priority, Source, Tender, TenderStatus, TenderSummary, Vendor } from '@/model/tender';
import { isBurning, isNewToday, isOnReview } from './counters';

export type Filters = {
  text?: string;
  source?: Source[];
  status?: TenderStatus[];
  priority?: Priority[];
  deadlineFrom?: string;
  deadlineTo?: string;
  nmcMin?: number;
  nmcMax?: number;
  vendor?: Vendor[];
  onlyEligible?: boolean;
  quick?: 'newToday' | 'burning' | 'review';
};

export type SortKey = 'priority' | 'deadline' | 'nmc' | 'published' | 'title' | 'status';

const ELIGIBILITY_CODES = ['nmc_limit', 'simplified_submission', 'not_smb_only'] as const;

export function isEligible(t: Tender): boolean {
  return ELIGIBILITY_CODES.every(
    (code) => t.scoreFactors.find((f) => f.code === code)?.passed === true,
  );
}

const hasItems = <T>(a?: T[]): a is T[] => !!a && a.length > 0;

export function applyFilters(ts: TenderSummary[], f: Filters, now: Date): TenderSummary[] {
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
    if (hasItems(f.priority) && !f.priority.includes(t.priority)) return false;
    if (f.deadlineFrom && new Date(t.deadlineAt) < new Date(f.deadlineFrom)) return false;
    if (f.deadlineTo && new Date(t.deadlineAt) > new Date(f.deadlineTo)) return false;
    if (f.nmcMin !== undefined && (t.nmc.amountRub === null || t.nmc.amountRub < f.nmcMin)) {
      return false;
    }
    if (f.nmcMax !== undefined && (t.nmc.amountRub === null || t.nmc.amountRub > f.nmcMax)) {
      return false;
    }
    if (hasItems(f.vendor) && !t.vendors.some((v) => f.vendor!.includes(v))) return false;
    if (f.onlyEligible && !isEligible(t)) return false;
    if (f.quick === 'newToday' && !isNewToday(t, now)) return false;
    if (f.quick === 'burning' && !isBurning(t, now)) return false;
    if (f.quick === 'review' && !isOnReview(t)) return false;
    return true;
  });
}

const PRIORITY_RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2, pending: 3 };
const STATUS_RANK: Record<TenderStatus, number> = {
  new: 0,
  review: 1,
  quote_ready: 2,
  submitted: 3,
  won: 4,
  lost: 5,
  declined: 6,
  archived: 7,
};

const time = (iso: string) => new Date(iso).getTime();

function byDefault(a: TenderSummary, b: TenderSummary): number {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    (b.score ?? -1) - (a.score ?? -1) ||
    time(a.deadlineAt) - time(b.deadlineAt)
  );
}

function keyValue(t: TenderSummary, key: SortKey): number | string | null {
  switch (key) {
    case 'priority':
      return PRIORITY_RANK[t.priority];
    case 'deadline':
      return time(t.deadlineAt);
    case 'nmc':
      return t.nmc.amountRub;
    case 'published':
      return time(t.publishedAt);
    case 'title':
      return t.title.toLowerCase();
    case 'status':
      return STATUS_RANK[t.status];
  }
}

export function sortTenders(
  ts: TenderSummary[],
  sort: { key: SortKey; dir: 'asc' | 'desc' } | null,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _now: Date,
): TenderSummary[] {
  const out = [...ts];
  if (!sort) return out.sort(byDefault);
  const sign = sort.dir === 'asc' ? 1 : -1;
  return out.sort((a, b) => {
    const va = keyValue(a, sort.key);
    const vb = keyValue(b, sort.key);
    // Nulls (e.g. absent НМЦ) always go last regardless of direction.
    if (va === null && vb === null) return byDefault(a, b);
    if (va === null) return 1;
    if (vb === null) return -1;
    const cmp = va < vb ? -1 : va > vb ? 1 : 0;
    return cmp * sign || byDefault(a, b);
  });
}
