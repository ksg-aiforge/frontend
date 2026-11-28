import type { Filters } from '@/domain/filters';
import type { SortKey } from '@/domain/queue';
import type {
  CatalogItem,
  FeedEntry,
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
  /** Opaque cursor for a sequential page; when present the server prefers it to `page`. */
  pageToken?: string;
  /** Clock for urgency, urgency and queue order; defaults to DEFAULT_NOW. */
  now?: Date;
};

/** Per-source load result: lets the UI tell an empty list from a failed load (robot spec, section 5). */
export type SourceStatus = { source: Source; ok: boolean; error?: string };

export type ListResult = {
  items: TenderSummary[];
  /** Deprecated compatibility field from older servers; live UI does not use it. */
  total?: number;
  /** When the data was last refreshed (ISO 8601, any offset). */
  updatedAt: string;
  sources: SourceStatus[];
  /** Opaque cursor for the immediately following page; absent on the last page or an older server. */
  nextPageToken?: string;
};

/** What the client sends with a status change; the backend writes the `status_change` feed entry from it. */
export type StatusChangeInput = {
  /** Optional comment of the change (may be empty; the entry is created anyway). */
  comment?: string;
  /** Author of the feed entry; defaults to the current user. */
  author?: string;
  /** The status the client saw; a real server answers 409 `status_conflict` when it has moved on. */
  expectedStatus?: TenderStatus;
};

export interface TenderApi {
  listTenders(q: ListQuery): Promise<ListResult>;
  countTenders(filters: Filters, now?: Date): Promise<number>;
  // `now` is the effective clock (defaults to DEFAULT_NOW); derived fields follow it.
  getTender(id: string, now?: Date): Promise<TenderDetail | null>;
  setDecision(id: string, value: DecisionValue, reason: string, now?: Date): Promise<TenderDetail>;
  /** Changes the status and appends a `status_change` entry to the feed (with the comment, if any). */
  setStatus(id: string, s: TenderStatus, input?: StatusChangeInput, now?: Date): Promise<TenderDetail>;
  /** Appends a `comment` entry. */
  addComment(id: string, text: string, author: string, now?: Date): Promise<TenderDetail>;
  /** Edits the text of an entry (sets `editedAt`). A `comment` cannot be emptied; a `status_change` comment can. */
  updateComment(id: string, commentId: string, text: string, now?: Date): Promise<TenderDetail>;
  /** Deletes a `comment` entry. A `status_change` entry cannot be deleted (audit trail). */
  deleteComment(id: string, commentId: string, now?: Date): Promise<TenderDetail>;
  /** The whole feed, oldest first. */
  listComments(id: string, now?: Date): Promise<FeedEntry[]>;
  getProposal(id: string, now?: Date): Promise<Proposal>;
  /** Stores the manager's КП; the backend rejects an incomplete draft (see isProposalComplete). */
  saveProposal(id: string, draft: ProposalDraft, now?: Date): Promise<Proposal>;
  listCatalog(): Promise<CatalogItem[]>;
  /** Removes the tender from the list; a later `getTender` returns null. Unknown id is an error. */
  deleteTender(id: string): Promise<void>;
  resetDemo(): Promise<void>;
}
