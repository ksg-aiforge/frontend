import { applyFilters } from '@/domain/filters';
import { sortTenders } from '@/domain/queue';
import {
  SOURCES,
  type FeedEntry,
  type DecisionValue,
  type Proposal,
  type ProposalDraft,
  type TenderDetail,
  type TenderStatus,
  type TenderSummary,
} from '@/model/tender';
import { DEFAULT_NOW } from '../clock';
import type { ListQuery, ListResult, StatusChangeInput, TenderApi } from '../types';
import { CATALOG } from './enrich';
import { applyAddComment, applyDeleteComment, applySaveProposal, applySetDecision, applySetStatus, applyUpdateComment } from './ops';
import { allDetails, deleteDetail, getDetail, resetStore, saveDetail, withDerived } from './store';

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

export const mockApi: TenderApi = {
  async countTenders(filters, now = DEFAULT_NOW) {
    return applyFilters(allDetails(now).map(toSummary), filters).length;
  },

  async listTenders(q: ListQuery): Promise<ListResult> {
    const now = q.now ?? DEFAULT_NOW;
    const all = allDetails(now).map(toSummary);
    const filtered = applyFilters(all, q.filters);
    const sorted = sortTenders(filtered, q.sort, now);
    const token = /^mock:(\d+)$/.exec(q.pageToken ?? '');
    const page = token ? Number(token[1]) : Math.max(1, q.page);
    const start = (page - 1) * q.pageSize;
    return {
      items: sorted.slice(start, start + q.pageSize),
      updatedAt: now.toISOString(),
      // The mock never fails a source.
      sources: SOURCES.map((source) => ({ source, ok: true })),
      nextPageToken: start + q.pageSize < sorted.length ? `mock:${page + 1}` : undefined,
    };
  },

  async getTender(id: string, now: Date = DEFAULT_NOW) {
    const detail = getDetail(id, now);
    if (!detail) return detail;
    return {
      ...detail,
      files: detail.files.map((file, index) => {
        const url = `/mock-docs/${id}-${index + 1}.pdf`;
        return { ...file, id: `mock-${index}`, previewUrl: url, originalUrl: url, previewState: 'ready' };
      }),
    };
  },

  async setDecision(id: string, value: DecisionValue, reason: string, now: Date = DEFAULT_NOW) {
    return commit(applySetDecision(need(id, now), value, reason, now));
  },

  async setStatus(id: string, s: TenderStatus, input: StatusChangeInput = {}, now: Date = DEFAULT_NOW) {
    return commit(applySetStatus(need(id, now), s, input, now));
  },

  async addComment(id: string, text: string, author: string, now: Date = DEFAULT_NOW) {
    return commit(applyAddComment(need(id, now), text, author, now));
  },

  async updateComment(id: string, commentId: string, text: string, now: Date = DEFAULT_NOW) {
    return commit(applyUpdateComment(need(id, now), commentId, text, now));
  },

  async deleteComment(id: string, commentId: string, now: Date = DEFAULT_NOW) {
    return commit(applyDeleteComment(need(id, now), commentId));
  },

  async listComments(id: string, now: Date = DEFAULT_NOW): Promise<FeedEntry[]> {
    return need(id, now).comments;
  },

  async getProposal(id: string, now: Date = DEFAULT_NOW): Promise<Proposal> {
    return need(id, now).proposal;
  },

  async saveProposal(id: string, draft: ProposalDraft, now: Date = DEFAULT_NOW): Promise<Proposal> {
    return commit(applySaveProposal(need(id, now), draft, now)).proposal;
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
