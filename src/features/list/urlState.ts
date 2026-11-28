import type { ParsedUrlQuery } from 'querystring';
import type { Filters } from '@/domain/filters';
import type { SortKey } from '@/domain/queue';
import { SOURCES, STATUSES, VENDORS } from '@/model/tender';

export type ListSort = { key: SortKey; dir: 'asc' | 'desc' } | null;
/** Everything the list page keeps between visits. */
export type ListState = { filters: Filters; sort: ListSort };

/** The URL omits default visibility settings. */
export const DEFAULT_LIST_STATE: ListState = { filters: {}, sort: null };

const SCORES: readonly string[] = ['0', '1', '2', '3', '4', '5', 'none'];
const SORT_KEYS: readonly SortKey[] = ['score', 'deadline', 'nmc', 'offer', 'published', 'title', 'vendor', 'customer', 'source', 'status'];
/** Query keys owned by the list state; any other key in the URL is left alone. `tab`, `admission` and `quick` are retired and dropped. */
const KEYS = ['tab', 'admission', 'archive', 'unmatched', 'unconfirmed', 'score', 'q', 'source', 'status', 'vendor', 'from', 'to', 'min', 'max', 'quick', 'sort', 'page'];

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

function oneOf<T extends string>(allowed: readonly T[], v: string | undefined): T | undefined {
  return allowed.find((a) => a === v);
}

function scoreOf(v: string | undefined): Filters['score'] {
  const picked = listOf(SCORES, v);
  return picked?.map((x) => (x === 'none' ? 'none' : (Number(x) as 0 | 1 | 2 | 3 | 4 | 5)));
}

function listOf<T extends string>(allowed: readonly T[], v: string | undefined): T[] | undefined {
  const picked = (v ?? '').split(',').filter((x): x is T => (allowed as readonly string[]).includes(x));
  return picked.length ? picked : undefined;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
function dateOf(v: string | undefined): string | undefined {
  if (!v) return undefined;
  const m = DATE_ONLY.exec(v);
  if (m) {
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? v : undefined;
  }
  return /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined;
}

function amountOf(v: string | undefined): number | undefined {
  if (v === undefined || v.trim() === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

/** Reads the list state from a URL query; invalid or missing values fall back to defaults. */
export function parseListState(query: ParsedUrlQuery): ListState {
  const get = (k: string) => first(query[k]);
  const filters: Filters = {};
  const set = <K extends keyof Filters>(k: K, v: Filters[K] | undefined) => {
    if (v !== undefined) filters[k] = v;
  };
  set('text', get('q') || undefined);
  set('source', listOf(SOURCES, get('source')));
  set('status', listOf(STATUSES, get('status')));
  set('vendor', listOf(VENDORS, get('vendor')));
  set('deadlineFrom', dateOf(get('from')));
  set('deadlineTo', dateOf(get('to')));
  set('nmcMin', amountOf(get('min')));
  set('nmcMax', amountOf(get('max')));
  set('includeArchived', get('archive') === '1' ? true : undefined);
  set('includeUnmatchedProducts', get('unmatched') === '1' ? true : undefined);
  set('includeUnconfirmedSoftware', get('unconfirmed') === '1' ? true : undefined);
  set('score', scoreOf(get('score')));

  const [sortKey, sortDir] = (get('sort') ?? '').split(':');
  const key = oneOf(SORT_KEYS, sortKey);
  const dir = oneOf(['asc', 'desc'] as const, sortDir);
  return {
    filters,
    sort: key && dir ? { key, dir } : null,
  };
}

/** Query params for a state; defaults are omitted so the plain list keeps a clean URL. */
export function serializeListState(s: ListState): Record<string, string> {
  const q: Record<string, string> = {};
  const f = s.filters;
  if (f.includeArchived) q.archive = '1';
  if (f.includeUnmatchedProducts) q.unmatched = '1';
  if (f.includeUnconfirmedSoftware) q.unconfirmed = '1';
  if (f.score?.length) q.score = f.score.join(',');
  if (f.text) q.q = f.text;
  if (f.source?.length) q.source = f.source.join(',');
  if (f.status?.length) q.status = f.status.join(',');
  if (f.vendor?.length) q.vendor = f.vendor.join(',');
  if (f.deadlineFrom) q.from = f.deadlineFrom;
  if (f.deadlineTo) q.to = f.deadlineTo;
  if (f.nmcMin !== undefined) q.min = String(f.nmcMin);
  if (f.nmcMax !== undefined) q.max = String(f.nmcMax);
  if (s.sort) q.sort = `${s.sort.key}:${s.sort.dir}`;
  return q;
}

/** The current query with its list params replaced by those of `s`; foreign params (`now`) are kept. */
export function mergeQuery(current: ParsedUrlQuery, s: ListState): ParsedUrlQuery {
  const rest = Object.fromEntries(Object.entries(current).filter(([k]) => !KEYS.includes(k)));
  return { ...rest, ...serializeListState(s) };
}

/** sessionStorage key under which the list page keeps its query for the card's back links. */
export const LIST_QUERY_KEY = 'aiforge.list.query.v1';

/** Remembers the list's serialized state; storage may be missing or blocked, then this is a no-op. */
export function saveListQuery(s: ListState): void {
  try {
    window.sessionStorage.setItem(LIST_QUERY_KEY, new URLSearchParams(serializeListState(s)).toString());
  } catch {
    /* storage unavailable: the back link just falls back to the plain list */
  }
}

/** `/tenders` plus the saved state. The saved text is parsed and re-serialized, never reused as is. */
export function savedListHref(): string {
  try {
    const raw = window.sessionStorage.getItem(LIST_QUERY_KEY) ?? '';
    const q = new URLSearchParams(
      serializeListState(parseListState(Object.fromEntries(new URLSearchParams(raw.slice(0, 2000))))),
    ).toString();
    return q ? `/tenders?${q}` : '/tenders';
  } catch {
    return '/tenders';
  }
}
