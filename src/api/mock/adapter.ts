import { applyFilters } from '@/domain/filters';
import { sortTenders } from '@/domain/queue';
import { isProposalComplete } from '@/domain/proposal';
import { allowedNextStatuses, nextStatusOnDecision } from '@/domain/status';
import {
  ProposalDraftSchema,
  SOURCES,
  type FeedEntry,
  type DecisionValue,
  type Proposal,
  type ProposalDraft,
  type TenderDetail,
  type TenderStatus,
  type TenderSummary,
} from '@/model/tender';
import { CURRENT_USER, SYSTEM_AUTHOR } from '@/domain/author';
import { DEFAULT_NOW } from '../clock';
import type { ListQuery, ListResult, StatusChangeInput, TenderApi } from '../types';
import { CATALOG } from './enrich';
import { allDetails, deleteDetail, getDetail, resetStore, saveDetail, withDerived } from './store';

const DEMO_USER = CURRENT_USER;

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

const newId = () => `c-${Date.now().toString(36)}-${seq++}`;

/** The feed entry of a status change (the system writes it itself when it moves a tender). */
function statusEntry(from: TenderStatus, to: TenderStatus, author: string, comment = ''): FeedEntry {
  return { id: newId(), kind: 'status_change', authorName: author, createdAt: new Date().toISOString(), text: comment.trim(), fromStatus: from, toStatus: to };
}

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
    const status = nextStatusOnDecision(d.status, value, d.proposal.saved !== null);
    const next: TenderDetail = {
      ...d,
      decision,
      decisionHistory: [...d.decisionHistory, decision],
      status,
      comments: status === d.status ? d.comments : [...d.comments, statusEntry(d.status, status, SYSTEM_AUTHOR)],
    };
    return commit(next);
  },

  async setStatus(id: string, s: TenderStatus, input: StatusChangeInput = {}, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    if (!allowedNextStatuses(d.status, d.proposal.saved !== null).includes(s)) {
      throw new Error(`Transition ${d.status} -> ${s} is not allowed`);
    }
    const entry = statusEntry(d.status, s, input.author ?? DEMO_USER, input.comment);
    return commit({ ...d, status: s, comments: [...d.comments, entry] });
  },

  async addComment(id: string, text: string, author: string, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    const trimmed = text.trim();
    if (!trimmed) throw new Error('Comment is empty');
    const comment: FeedEntry = { id: newId(), kind: 'comment', authorName: author, createdAt: new Date().toISOString(), text: trimmed };
    return commit({ ...d, comments: [...d.comments, comment] });
  },

  async updateComment(id: string, commentId: string, text: string, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    const entry = d.comments.find((c) => c.id === commentId);
    if (!entry) throw new Error(`Feed entry not found: ${commentId}`);
    const trimmed = text.trim();
    if (!trimmed && entry.kind === 'comment') throw new Error('Comment is empty');
    const edited: FeedEntry = { ...entry, text: trimmed, editedAt: new Date().toISOString() };
    return commit({ ...d, comments: d.comments.map((c) => (c.id === commentId ? edited : c)) });
  },

  async deleteComment(id: string, commentId: string, now: Date = DEFAULT_NOW) {
    const d = need(id, now);
    const entry = d.comments.find((c) => c.id === commentId);
    if (!entry) throw new Error(`Feed entry not found: ${commentId}`);
    if (entry.kind !== 'comment') throw new Error('A status change cannot be deleted');
    return commit({ ...d, comments: d.comments.filter((c) => c.id !== commentId) });
  },

  async listComments(id: string, now: Date = DEFAULT_NOW): Promise<FeedEntry[]> {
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
    const comments = status === d.status ? d.comments : [...d.comments, statusEntry(d.status, status, SYSTEM_AUTHOR)];
    return commit({ ...d, status, comments, proposal: { system: d.proposal.system, saved } }).proposal;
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
