import { applyFilters } from '@/domain/filters';
import { counters } from '@/domain/counters';
import { sortTenders } from '@/domain/queue';
import { allowedNextStatuses, nextStatusOnDecision } from '@/domain/status';
import { SOURCES, type DecisionValue, type TenderDetail, type TenderStatus, type TenderSummary } from '@/model/tender';
import { DEFAULT_NOW } from '../clock';
import type { ListQuery, ListResult, TenderApi } from '../types';
import { allDetails, getDetail, resetStore, saveDetail } from './store';

const DEMO_USER = 'Менеджер';

function toSummary(d: TenderDetail): TenderSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { items, files, comments, decisionHistory, quoteDraft, ...summary } = d;
  return summary;
}

function need(id: string, now: Date): TenderDetail {
  const d = getDetail(id, now);
  if (!d) throw new Error(`Tender not found: ${id}`);
  return d;
}

let seq = 0;

export const mockApi: TenderApi = {
  async listTenders(q: ListQuery): Promise<ListResult> {
    const now = q.now ?? DEFAULT_NOW;
    const all = allDetails(now).map(toSummary);
    const filtered = applyFilters(all, q.filters, now);
    const sorted = sortTenders(filtered, q.sort, now);
    const start = (Math.max(1, q.page) - 1) * q.pageSize;
    return {
      items: sorted.slice(start, start + q.pageSize),
      total: sorted.length,
      // Counters describe what the quick filters will show inside the requested admission tab;
      // other filters (text, source, ...) do not change them.
      updatedAt: now.toISOString(),
      // The mock never fails a source.
      sources: SOURCES.map((source) => ({ source, ok: true })),
      counters: counters(q.filters.admission ? applyFilters(all, { admission: q.filters.admission }, now) : all, now),
    };
  },

  async getTender(id: string, now: Date = DEFAULT_NOW) {
    return getDetail(id, now);
  },

  async setDecision(id: string, value: DecisionValue, reason: string, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    const decision = { value, reason, at: new Date().toISOString(), by: DEMO_USER };
    const next: TenderDetail = {
      ...d,
      decision,
      decisionHistory: [...d.decisionHistory, decision],
      status: nextStatusOnDecision(d.status, value, !!d.quoteDraft),
    };
    saveDetail(next);
    return next;
  },

  async setStatus(id: string, s: TenderStatus, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    if (!allowedNextStatuses(d.status).includes(s)) {
      throw new Error(`Transition ${d.status} -> ${s} is not allowed`);
    }
    const next = { ...d, status: s };
    saveDetail(next);
    return next;
  },

  async addComment(id: string, text: string, author: string, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Comment is empty');
    const at = new Date().toISOString();
    const comment = { id: `c-${Date.now().toString(36)}-${seq++}`, author, at, text: trimmed };
    const next = { ...d, comments: [...d.comments, comment] };
    saveDetail(next);
    return next;
  },

  async resetDemo() {
    resetStore();
  },
};
