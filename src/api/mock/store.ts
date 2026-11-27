import { CURRENT_USER } from '@/domain/author';
import { offerRubOf } from '@/domain/proposal';
import { DEFAULT_NOW } from '../clock';
import { TenderDetailSchema, type TenderDetail } from '@/model/tender';
import { enrichDetail, proposalFromQuoteDraft, type RawQuoteDraft, type RawTender } from './enrich';
import { FIXTURES } from '@/fixtures/load';
import { dataMode } from '../hybrid/mode';

const mode = dataMode();
export const STORAGE_KEY = mode === 'work-v1' ? 'aiforge.work.v1' : 'aiforge.demo.v1';
/** Ids of deleted tenders; kept next to the overrides and cleared with them by `resetStore` (`?reset=1`). */
export const DELETED_KEY = mode === 'work-v1' ? 'aiforge.work.deleted.v1' : 'aiforge.demo.deleted.v1';

const raws: RawTender[] = FIXTURES.items;
const rawById = new Map(raws.map((r) => [r.id, r]));

/** Fields a user can change; everything else is derived from the raw fixture and the clock. */
type Saved = Pick<TenderDetail, 'id' | 'status' | 'decision' | 'decisionHistory' | 'comments' | 'proposal'>;

/** Values derived from user-changed fields: the comment count and the saved КП total. */
export function withDerived(d: TenderDetail): TenderDetail {
  return { ...d, commentsCount: d.comments.length, offerRub: offerRubOf(d.proposal) };
}

const storage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Round 4: every КП price includes 22 % VAT, so an older row with rate 0 becomes 22. */
function withStandardVat(proposal: unknown): unknown {
  if (!isObject(proposal)) return proposal;
  const fix = (draft: unknown): unknown =>
    isObject(draft) && Array.isArray(draft.rows)
      ? { ...draft, rows: draft.rows.map((r) => (isObject(r) ? { ...r, vatRate: 22 } : r)) }
      : draft;
  return { ...proposal, system: fix(proposal.system), saved: fix(proposal.saved) };
}

/** Round 4b: a plain comment `{author, at, text}` becomes a feed entry of kind `comment`; current entries stay as they are. */
export function upgradeLegacyEntry(value: unknown): unknown {
  if (!isObject(value)) return value;
  const legacy = !('kind' in value);
  const { author, at, ...rest } = value;
  // One entry without an author or a date must not cost the manager the whole saved tender: repair it by defaults.
  const authorName = typeof (legacy ? author : rest.authorName) === 'string' ? (legacy ? author : rest.authorName) : CURRENT_USER;
  const createdAt = typeof (legacy ? at : rest.createdAt) === 'string' ? (legacy ? at : rest.createdAt) : DEFAULT_NOW.toISOString();
  return legacy ? { ...rest, kind: 'comment', authorName, createdAt } : { ...rest, authorName, createdAt };
}

/**
 * Upgrades an older record (round 1: no `proposal`, `commentsCount`, `offerRub`; optional `quoteDraft`;
 * rounds 1-2: no `archived`, status `review` or `archived`) to the current shape. Status, decision, history and comments are kept as they were.
 */
export function upgradeLegacyRecord(value: unknown): unknown {
  if (!isObject(value)) return value;
  // Round 3 retired the statuses `review` (-> new) and `archived` (-> excluded) and added the derived `archived` flag.
  const status = value.status === 'review' ? 'new' : value.status === 'archived' ? 'excluded' : value.status;
  const current: Record<string, unknown> = {
    ...value,
    status,
    archived: typeof value.archived === 'boolean' ? value.archived : false,
    ...(Array.isArray(value.comments) ? { comments: value.comments.map(upgradeLegacyEntry) } : {}),
  };
  if ('proposal' in current) return { ...current, proposal: withStandardVat(current.proposal) };
  const { quoteDraft, ...rest } = current;
  const comments = Array.isArray(rest.comments) ? rest.comments : [];
  const items = Array.isArray(rest.items) ? (rest.items as never[]) : [];
  const payment = (isObject(rest.payment) ? rest.payment : { kind: 'unknown', days: null }) as never;
  return {
    ...rest,
    commentsCount: typeof rest.commentsCount === 'number' ? rest.commentsCount : comments.length,
    offerRub: null,
    proposal: proposalFromQuoteDraft(
      String(rest.id),
      items,
      payment,
      isObject(quoteDraft) ? (quoteDraft as unknown as RawQuoteDraft) : undefined,
    ),
  };
}

/** Persisted overrides only; anything invalid or unknown is dropped so fixtures win. */
function readOverrides(): Record<string, TenderDetail> {
  try {
    const text = storage()?.getItem(STORAGE_KEY);
    if (!text) return {};
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const out: Record<string, TenderDetail> = {};
    for (const [id, value] of Object.entries(parsed)) {
      const r = TenderDetailSchema.safeParse(upgradeLegacyRecord(value));
      // Ids of server tenders (hybrid mode) are kept too: they are the overlay on top of what the server returns.
      if (r.success && r.data.id === id) out[id] = r.data;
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
    proposal: d.proposal,
  };
}

// Persisted form keeps full, schema-valid details; only the user-changed fields are applied
// on top of a record freshly enriched with the effective clock.
let persisted: Record<string, TenderDetail> | null = null;
const ensure = () => (persisted ??= readOverrides());

function compose(raw: RawTender, now: Date): TenderDetail {
  const base = enrichDetail(raw, now);
  const stored = ensure()[raw.id];
  if (!stored) return base;
  const saved = pickSaved(stored);
  // The system proposal always follows the fixture; only the manager's saved КП is persisted.
  return withDerived({ ...base, ...saved, proposal: { system: base.proposal.system, saved: saved.proposal.saved } });
}

function readDeleted(): Set<string> {
  try {
    const parsed: unknown = JSON.parse(storage()?.getItem(DELETED_KEY) ?? '[]');
    return new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []);
  } catch {
    return new Set();
  }
}

let deleted: Set<string> | null = null;
const ensureDeleted = () => (deleted ??= readDeleted());

/** The stored record of a tender (a fixture's or a server tender's overlay), if any. */
export function getStored(id: string): TenderDetail | undefined {
  return ensure()[id];
}

/** Forgets the stored record of a tender (the server's answer wins). */
export function dropStored(id: string): void {
  const o = ensure();
  if (!(id in o)) return;
  delete o[id];
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(o));
  } catch {
    // see saveDetail
  }
}

export function isDeleted(id: string): boolean {
  return ensureDeleted().has(id);
}

/** Marks any tender (fixture or server) as deleted locally; false when it already is. */
export function markDeleted(id: string): boolean {
  const gone = ensureDeleted();
  if (gone.has(id)) return false;
  gone.add(id);
  try {
    storage()?.setItem(DELETED_KEY, JSON.stringify([...gone]));
  } catch {
    // see saveDetail
  }
  dropStored(id);
  return true;
}

/** Which parts of a server tender the local overlay overrides (hybrid mode). */
export type OverlayAspect = 'status' | 'comments' | 'proposal' | 'decision';
export const ASPECTS_KEY = mode === 'work-v1' ? 'aiforge.work.overlay.v1' : 'aiforge.api.overlay.v1';

function readAspects(): Record<string, OverlayAspect[]> {
  try {
    const parsed: unknown = JSON.parse(storage()?.getItem(ASPECTS_KEY) ?? '{}');
    return isObject(parsed) ? (parsed as Record<string, OverlayAspect[]>) : {};
  } catch {
    return {};
  }
}

let aspects: Record<string, OverlayAspect[]> | null = null;
const ensureAspects = () => (aspects ??= readAspects());

export const getAspects = (id: string): OverlayAspect[] => ensureAspects()[id] ?? [];

export function setAspects(id: string, list: OverlayAspect[]): void {
  const a = ensureAspects();
  if (list.length) a[id] = list;
  else delete a[id];
  try {
    storage()?.setItem(ASPECTS_KEY, JSON.stringify(a));
  } catch {
    // see saveDetail
  }
}

export function allDetails(now: Date): TenderDetail[] {
  const gone = ensureDeleted();
  return raws.filter((r) => !gone.has(r.id)).map((r) => compose(r, now));
}

export function getDetail(id: string, now: Date): TenderDetail | null {
  const raw = rawById.get(id);
  return raw && !ensureDeleted().has(id) ? compose(raw, now) : null;
}

/** Marks a fixture tender as deleted (persisted); false when it does not exist or is already gone. */
export function deleteDetail(id: string): boolean {
  if (!rawById.has(id)) return false;
  const gone = ensureDeleted();
  if (gone.has(id)) return false;
  gone.add(id);
  try {
    storage()?.setItem(DELETED_KEY, JSON.stringify([...gone]));
  } catch {
    // Storage may be full or blocked: the in-memory state still works for this session.
  }
  const o = ensure();
  if (o[id]) {
    delete o[id];
    try {
      storage()?.setItem(STORAGE_KEY, JSON.stringify(o));
    } catch {
      // see above
    }
  }
  return true;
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
  deleted = new Set();
  aspects = {};
  try {
    storage()?.removeItem(ASPECTS_KEY);
    storage()?.removeItem(STORAGE_KEY);
    storage()?.removeItem(DELETED_KEY);
  } catch {
    // ignore
  }
}
