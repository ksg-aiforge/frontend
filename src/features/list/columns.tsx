import Link from 'next/link';
import { createContext, useContext } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { NmcCell } from './NmcCell';
import { formatMskShort, formatRub } from '@/domain/format';
import type { SortKey } from '@/domain/queue';
import { ru, SOURCE_LABEL, SOURCE_SHORT, STATUS_LABEL, VENDOR_LABEL } from '@/i18n/ru';
import type { TenderStatus, TenderSummary } from '@/model/tender';
import type { TableColumnMeta } from '@/ui/table';
import { DeadlineCell } from './DeadlineCell';
import { scoreText, ScoreTag } from './ScoreTag';
import { StatusCell } from './StatusCell';
import classes from './list.module.css';

const MAX_VENDOR_TAGS = 2;

export type ListColumnId =
  | 'score'
  | 'title'
  | 'vendors'
  | 'customer'
  | 'source'
  | 'deadline'
  | 'nmc'
  | 'offer'
  | 'status';

/** One column of the list: header, width, sort key and the plain text the export writes for it. */
export type ListColumnSpec = {
  id: ListColumnId;
  header: string;
  width?: number;
  /** For the flexible column: it never gets narrower than this. */
  minWidth?: number;
  sortKey?: SortKey;
  /** The value as the table shows it, as plain text (used by the xlsx export). */
  text: (t: TenderSummary) => string;
};

const c = ru.list.columns;

/** The columns in table order (R5). Single source for the table header, the sort keys and the export. */
export const LIST_COLUMNS: ListColumnSpec[] = [
  { id: 'score', header: c.score, width: 84, sortKey: 'score', text: (t) => scoreText(t.score) },
  { id: 'title', header: c.title, minWidth: 220, sortKey: 'title', text: (t) => `${t.listings[0].number} ${t.title}` },
  { id: 'vendors', header: c.vendors, width: 100, text: (t) => t.vendors.map((v) => VENDOR_LABEL[v]).join(', ') },
  { id: 'customer', header: c.customer, width: 112, text: (t) => t.customer.name },
  { id: 'source', header: c.source, width: 104, text: (t) => SOURCE_SHORT[t.listings[0].source] },
  { id: 'deadline', header: c.deadline, width: 150, sortKey: 'deadline', text: (t) => formatMskShort(t.deadlineAt) },
  { id: 'nmc', header: c.nmc, width: 96, sortKey: 'nmc', text: (t) => formatRub(t.nmc.amountRub, t.nmc.state) },
  { id: 'offer', header: c.offer, width: 120, text: (t) => (t.offerRub === null ? '' : formatRub(t.offerRub, 'known')) },
  { id: 'status', header: c.status, width: 200, sortKey: 'status', text: (t) => STATUS_LABEL[t.status] },
];

export const SORT_KEY_BY_COLUMN: Partial<Record<string, SortKey>> = Object.fromEntries(
  LIST_COLUMNS.filter((col) => col.sortKey).map((col) => [col.id, col.sortKey]),
);

export type ColumnContext = {
  now: Date;
  /** Optimistic statuses of rows whose change is in flight. */
  pendingStatus: Record<string, TenderStatus>;
  commentsOpenId: string | null;
  onStatusChange: (id: string, status: TenderStatus) => void;
  onToggleComments: (id: string) => void;
};

/**
 * Page state the cells need. It travels through context so the column definitions stay the same objects:
 * new definitions would remount every cell (and close an open dropdown) on each change.
 */
export const ListColumnContext = createContext<ColumnContext>({
  now: new Date(0),
  pendingStatus: {},
  commentsOpenId: null,
  onStatusChange: () => undefined,
  onToggleComments: () => undefined,
});

function DeadlineConnected({ t }: { t: TenderSummary }) {
  const { now } = useContext(ListColumnContext);
  return <DeadlineCell deadlineAt={t.deadlineAt} verified={t.deadlineTzVerified} mayExtend={t.mayExtend} now={now} />;
}

function StatusConnected({ t }: { t: TenderSummary }) {
  const ctx = useContext(ListColumnContext);
  return (
    <StatusCell
      tender={t}
      status={ctx.pendingStatus[t.id] ?? t.status}
      commentsOpen={ctx.commentsOpenId === t.id}
      onStatusChange={ctx.onStatusChange}
      onToggleComments={ctx.onToggleComments}
    />
  );
}

const CELLS: Record<ListColumnId, (t: TenderSummary) => React.ReactNode> = {
  score: (t) => <ScoreTag score={t.score} conditions={t.scoreConditions} explanation={t.scoreExplanation} />,
  title: (t) => (
    <div className={classes.titleCell}>
      <span className={classes.number}>{t.listings[0].number}</span>
      <Link href={`/tenders/${t.id}`} className={classes.titleLink} title={t.title} onClick={(e) => e.stopPropagation()}>
        {t.title}
      </Link>
    </div>
  ),
  vendors: (t) => (
    <div className={classes.vendors} data-testid="vendors-cell">
      {t.vendors.slice(0, MAX_VENDOR_TAGS).map((v) => (
        <span key={v} className={classes.tag} title={VENDOR_LABEL[v]}>
          {VENDOR_LABEL[v]}
        </span>
      ))}
      {t.vendors.length > MAX_VENDOR_TAGS && (
        <span className={classes.tag} data-more title={t.vendors.slice(MAX_VENDOR_TAGS).map((v) => VENDOR_LABEL[v]).join(', ')}>
          {ru.list.vendorMore(t.vendors.length - MAX_VENDOR_TAGS)}
        </span>
      )}
    </div>
  ),
  customer: (t) => (
    <div className={classes.truncate} title={t.customer.name}>
      {t.customer.name}
    </div>
  ),
  source: (t) => <div className={classes.truncate} title={SOURCE_LABEL[t.listings[0].source]}>
      {SOURCE_SHORT[t.listings[0].source]}
    </div>,
  deadline: (t) => <DeadlineConnected t={t} />,
  nmc: (t) => <NmcCell nmc={t.nmc} />,
  offer: (t) => (t.offerRub === null ? null : <span data-testid="offer-cell">{formatRub(t.offerRub, 'known')}</span>),
  status: (t) => <StatusConnected t={t} />,
};

/** TanStack column definitions for the list table, in LIST_COLUMNS order. */
export function buildTableColumns(): ColumnDef<TenderSummary, unknown>[] {
  return LIST_COLUMNS.map((spec) => ({
    id: spec.id,
    header: spec.header,
    meta: { width: spec.width, sortable: !!spec.sortKey } satisfies TableColumnMeta,
    cell: ({ row }) => CELLS[spec.id](row.original),
  }));
}


/** The table never gets narrower than its fixed columns plus the minimum of the flexible one. */
export const LIST_MIN_WIDTH = LIST_COLUMNS.reduce((sum, c) => sum + (c.width ?? c.minWidth ?? 0), 0);
