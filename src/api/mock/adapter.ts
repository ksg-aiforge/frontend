import { applyFilters } from '@/domain/filters';
import { sortTenders } from '@/domain/queue';
import { isProposalComplete } from '@/domain/proposal';
import { allowedNextStatuses, nextStatusOnDecision } from '@/domain/status';
import {
  ProposalDraftSchema,
  SOURCES,
  type Comment,
  type DecisionValue,
  type Proposal,
  type ProposalDraft,
  type TenderDetail,
  type TenderStatus,
  type TenderSummary,
} from '@/model/tender';
import { DEFAULT_NOW } from '../clock';
import type { ListQuery, ListResult, TenderApi } from '../types';
import { CATALOG } from './enrich';
import { allDetails, deleteDetail, getDetail, resetStore, saveDetail, withDerived } from './store';

const DEMO_USER = 'Менеджер';

function toSummary(d: TenderDetail): TenderSummary {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { items, files, comments, decisionHistory, proposal, ...summary } = d;
  return summary;
}

function need(id: string, now: Date): TenderDetail {
  const d = getDetail(id, now);
  if (!d) throw new Error(`Tender not found: ${id}`);
  return d;
}

/** Derives the summary fields, persists the record and returns what a client would read next. */
function commit(next: TenderDetail): TenderDetail {
  const d = withDerived(next);
  saveDetail(d);
  return d;
}

let seq = 0;

export const mockApi: TenderApi = {
  async listTenders(q: ListQuery): Promise<ListResult> {
    const now = q.now ?? DEFAULT_NOW;
    const all = allDetails(now).map(toSummary);
    const filtered = applyFilters(all, q.filters);
    const sorted = sortTenders(filtered, q.sort, now);
    const start = (Math.max(1, q.page) - 1) * q.pageSize;
    return {
      items: sorted.slice(start, start + q.pageSize),
      total: sorted.length,
      updatedAt: now.toISOString(),
      // The mock never fails a source.
      sources: SOURCES.map((source) => ({ source, ok: true })),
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
      status: nextStatusOnDecision(d.status, value, d.proposal.saved !== null),
    };
    return commit(next);
  },

  async setStatus(id: string, s: TenderStatus, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    if (!allowedNextStatuses(d.status, d.proposal.saved !== null).includes(s)) {
      throw new Error(`Transition ${d.status} -> ${s} is not allowed`);
    }
    const next = { ...d, status: s };
    return commit(next);
  },

  async addComment(id: string, text: string, author: string, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Comment is empty');
    const at = new Date().toISOString();
    const comment = { id: `c-${Date.now().toString(36)}-${seq++}`, author, at, text: trimmed };
    const next = { ...d, comments: [...d.comments, comment] };
    return commit(next);
  },

  async listComments(id: string, now: Date = DEFAULT_NOW): Promise<Comment[]> {
    return need(id, now).comments;
  },

  async getProposal(id: string, now: Date = DEFAULT_NOW): Promise<Proposal> {
    return need(id, now).proposal;
  },

  async saveProposal(id: string, draft: ProposalDraft, now: Date = DEFAULT_NOW): Promise<Proposal> {
    const d = need(id, now);
    const checked = ProposalDraftSchema.parse(draft);
    if (!isProposalComplete(checked)) throw new Error('Proposal is incomplete');
    // Stamped with the demo clock, so the contract examples stay reproducible.
    const saved = { ...checked, savedAt: now.toISOString() };
    // Saving a КП is what makes a new tender «КП готово» (the system sets it, as the contract says).
    const status = d.status === 'new' ? 'quote_ready' : d.status;
    return commit({ ...d, status, proposal: { system: d.proposal.system, saved } }).proposal;
  },

  async listCatalog() {
    return CATALOG;
  },

  async deleteTender(id: string) {
    if (!deleteDetail(id)) throw new Error(`Tender not found: ${id}`);
  },

  async resetDemo() {
    resetStore();
  },
};
