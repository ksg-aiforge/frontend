// Reference rules for the backend (see docs/data-contract.md); the UI only displays results of these in mock mode.
import { SOURCE_SHORT, VENDOR_LABEL } from '@/i18n/ru';
import { STATUSES, type Tender } from '@/model/tender';

const HOUR = 3_600_000;
const time = (iso: string) => new Date(iso).getTime();

function submitTier(t: Tender, now: Date): number {
  const verdict = t.scoreConditions.find((c) => c.code === 'time_to_submit')?.verdict;
  if (verdict !== 'yes') return 2;
  const left = time(t.deadlineAt) - now.getTime();
  return left >= 0 && left <= 24 * HOUR ? 0 : 1;
}

function paymentRisk(t: Tender): number {
  const { kind, days } = t.payment;
  if (kind === 'prepay') return 0;
  if (kind === 'postpay' && days !== null) return days <= 7 ? 1 : 2;
  return 3;
}

const allKeyVendors = (t: Tender) =>
  t.vendors.length > 0 && t.vendors.every((v) => v !== 'other') ? 0 : 1;

const str = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function compareQueue(a: Tender, b: Tender, now: Date): number {
  const nmcA = a.nmc.amountRub ?? -1;
  const nmcB = b.nmc.amountRub ?? -1;
  const la = a.listings[0];
  const lb = b.listings[0];
  return (
    (b.score ?? -1) - (a.score ?? -1) ||
    submitTier(a, now) - submitTier(b, now) ||
    paymentRisk(a) - paymentRisk(b) ||
    allKeyVendors(a) - allKeyVendors(b) ||
    nmcB - nmcA ||
    time(a.deadlineAt) - time(b.deadlineAt) ||
    str(la.source, lb.source) ||
    str(la.number, lb.number) ||
    str(a.lotNumber ?? '', b.lotNumber ?? '')
  );
}

export type SortKey = 'score' | 'deadline' | 'nmc' | 'offer' | 'published' | 'title' | 'vendor' | 'customer' | 'source' | 'status';

/** Statuses sort in the order of the lifecycle (the order of `STATUSES`). */
const STATUS_RANK = new Map<string, number>(STATUSES.map((s, i) => [s, i]));

const collator = new Intl.Collator('ru', { sensitivity: 'base', numeric: true });

function keyValue(t: Tender, key: SortKey): number | string | null {
  switch (key) {
    case 'score':
      return t.score;
    case 'deadline':
      return time(t.deadlineAt);
    case 'nmc':
      return t.nmc.amountRub;
    // The offer price (ЦКП) of the saved КП; no КП sorts last in both directions.
    case 'offer':
      return t.offerRub;
    case 'published':
      return time(t.publishedAt);
    case 'title':
      return t.title.toLowerCase();
    // Alphabetical by what the column shows (the first vendor; the short platform name).
    case 'vendor':
      return t.vendors.length ? VENDOR_LABEL[t.vendors[0]] : null;
    case 'customer':
      return t.customer.name;
    case 'source':
      return SOURCE_SHORT[t.listings[0].source];
    case 'status':
      return STATUS_RANK.get(t.status) ?? STATUSES.length;
  }
}

/** Sorting never filters. */
export function sortTenders(
  ts: Tender[],
  sort: { key: SortKey; dir: 'asc' | 'desc' } | null,
  now: Date,
): Tender[] {
  const out = [...ts];
  if (!sort) return out.sort((a, b) => compareQueue(a, b, now));
  const sign = sort.dir === 'asc' ? 1 : -1;
  return out.sort((a, b) => {
    const va = keyValue(a, sort.key);
    const vb = keyValue(b, sort.key);
    // Nulls (e.g. absent НМЦ) always go last regardless of direction.
    if (va === null && vb === null) return compareQueue(a, b, now);
    if (va === null) return 1;
    if (vb === null) return -1;
    const cmp =
      typeof va === 'string' && typeof vb === 'string' ? collator.compare(va, vb) : va < vb ? -1 : va > vb ? 1 : 0;
    return cmp * sign || compareQueue(a, b, now);
  });
}
