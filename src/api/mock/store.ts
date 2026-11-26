import { TenderDetailSchema, type TenderDetail } from '@/model/tender';
import { enrichDetail, type RawTender } from './enrich';
import rawFixtures from '@/fixtures/tenders.json';

export const STORAGE_KEY = 'aiforge.demo.v1';

type State = Record<string, TenderDetail>;

function fixtureState(): State {
  const out: State = {};
  for (const raw of rawFixtures as unknown as RawTender[]) out[raw.id] = enrichDetail(raw);
  return out;
}

const storage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
};

/** Persisted overrides only; anything invalid is dropped so fixtures win. */
function readOverrides(): State {
  try {
    const text = storage()?.getItem(STORAGE_KEY);
    if (!text) return {};
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return {};
    const out: State = {};
    for (const [id, value] of Object.entries(parsed)) {
      const r = TenderDetailSchema.safeParse(value);
      if (r.success && r.data.id === id) out[id] = r.data;
    }
    return out;
  } catch {
    return {};
  }
}

let state: State | null = null;
let overrides: State = {};

function ensure(): State {
  if (!state) {
    overrides = readOverrides();
    state = { ...fixtureState(), ...overrides };
  }
  return state;
}

export function allDetails(): TenderDetail[] {
  return Object.values(ensure());
}

export function getDetail(id: string): TenderDetail | null {
  return ensure()[id] ?? null;
}

export function saveDetail(detail: TenderDetail): void {
  ensure()[detail.id] = detail;
  overrides[detail.id] = detail;
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // Storage may be full or blocked: the in-memory state still works for this session.
  }
}

export function resetStore(): void {
  state = null;
  overrides = {};
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
