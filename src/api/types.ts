import type { counters } from '@/domain/counters';
import type { Filters } from '@/domain/filters';
import type { SortKey } from '@/domain/queue';
import type { DecisionValue, TenderDetail, TenderStatus, TenderSummary } from '@/model/tender';

export type Counters = ReturnType<typeof counters>;

export type ListQuery = {
  filters: Filters;
  sort: { key: SortKey; dir: 'asc' | 'desc' } | null;
  /** 1-based. */
  page: number;
  pageSize: number;
  /** Clock for urgency, quick filters and queue order; defaults to DEFAULT_NOW. */
  now?: Date;
};

export type ListResult = { items: TenderSummary[]; total: number; counters: Counters };

export interface TenderApi {
  listTenders(q: ListQuery): Promise<ListResult>;
  getTender(id: string): Promise<TenderDetail | null>;
  setDecision(id: string, value: DecisionValue, reason: string): Promise<TenderDetail>;
  setStatus(id: string, s: TenderStatus): Promise<TenderDetail>;
  addComment(id: string, text: string, author: string): Promise<TenderDetail>;
  resetDemo(): Promise<void>;
}
