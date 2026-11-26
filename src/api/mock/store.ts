import { TenderDetailSchema, type TenderDetail } from '@/model/tender';
import { enrichDetail, type RawTender } from './enrich';
import rawFixtures from '@/fixtures/tenders.json';

export const STORAGE_KEY = 'aiforge.demo.v1';

const raws: RawTender[] = rawFixtures as unknown as RawTender[];
const rawById = new Map(raws.map((r) => [r.id, r]));

/** Fields a user can change; everything else is derived from the raw fixture and the clock. */
type Saved = Pick<TenderDetail, 'id' | 'status' | 'decision' | 'decisionHistory' | 'comments'> & {
  quoteDraft?: TenderDetail['quoteDraft'];
};

const storage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};

/** Persisted overrides only; anything invalid or unknown is dropped so fixtures win. */
function readOverrides(): Record<string, TenderDetail> {
  try {
    const text = storage()?.getItem(STORAGE_KEY);
    if (!text) return {};
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const out: Record<string, TenderDetail> = {};
    for (const [id, value] of Object.entries(parsed)) {
      const r = TenderDetailSchema.safeParse(value);
      if (r.success && r.data.id === id && rawById.has(id)) out[id] = r.data;
    }
    return out;
  } catch {
    return {};
  }
}

function pickSaved(d: TenderDetail): Saved {
  return {
    id: d.id,
    status: d.status,
    decision: d.decision,
    decisionHistory: d.decisionHistory,
    comments: d.comments,
    ...(d.quoteDraft ? { quoteDraft: d.quoteDraft } : {}),
  };
}

// Persisted form keeps full, schema-valid details; only the user-changed fields are applied
// on top of a record freshly enriched with the effective clock.
let persisted: Record<string, TenderDetail> | null = null;
const ensure = () => (persisted ??= readOverrides());

function compose(raw: RawTender, now: Date): TenderDetail {
  const base = enrichDetail(raw, now);
  const stored = ensure()[raw.id];
  return stored ? { ...base, ...pickSaved(stored) } : base;
}

export function allDetails(now: Date): TenderDetail[] {
  return raws.map((r) => compose(r, now));
}

export function getDetail(id: string, now: Date): TenderDetail | null {
  const raw = rawById.get(id);
  return raw ? compose(raw, now) : null;
}

export function saveDetail(detail: TenderDetail): void {
  const o = ensure();
  o[detail.id] = detail;
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(o));
  } catch {
    // Storage may be full or blocked: the in-memory state still works for this session.
  }
}

export function resetStore(): void {
  persisted = {};
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
