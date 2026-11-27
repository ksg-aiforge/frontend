import type { Filters } from '@/domain/filters';
import type { SortKey } from '@/domain/queue';
import type {
  CatalogItem,
  Comment,
  DecisionValue,
  Proposal,
  ProposalDraft,
  Source,
  TenderDetail,
  TenderStatus,
  TenderSummary,
} from '@/model/tender';

export type ListQuery = {
  filters: Filters;
  sort: { key: SortKey; dir: 'asc' | 'desc' } | null;
  /** 1-based. */
  page: number;
  pageSize: number;
  /** Clock for urgency, urgency and queue order; defaults to DEFAULT_NOW. */
  now?: Date;
};

/** Per-source load result: lets the UI tell an empty list from a failed load (robot spec, section 5). */
export type SourceStatus = { source: Source; ok: boolean; error?: string };

export type ListResult = {
  items: TenderSummary[];
  total: number;
  /** When the data was last refreshed (ISO 8601, any offset). */
  updatedAt: string;
  sources: SourceStatus[];
};

export interface TenderApi {
  listTenders(q: ListQuery): Promise<ListResult>;
  // `now` is the effective clock (defaults to DEFAULT_NOW); derived fields follow it.
  getTender(id: string, now?: Date): Promise<TenderDetail | null>;
  setDecision(id: string, value: DecisionValue, reason: string, now?: Date): Promise<TenderDetail>;
  setStatus(id: string, s: TenderStatus, now?: Date): Promise<TenderDetail>;
  addComment(id: string, text: string, author: string, now?: Date): Promise<TenderDetail>;
  listComments(id: string, now?: Date): Promise<Comment[]>;
  getProposal(id: string, now?: Date): Promise<Proposal>;
  /** Stores the manager's КП; the backend rejects an incomplete draft (see isProposalComplete). */
  saveProposal(id: string, draft: ProposalDraft, now?: Date): Promise<Proposal>;
  listCatalog(): Promise<CatalogItem[]>;
  /** Removes the tender from the list; a later `getTender` returns null. Unknown id is an error. */
  deleteTender(id: string): Promise<void>;
  resetDemo(): Promise<void>;
}
