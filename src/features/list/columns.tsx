import Link from 'next/link';
import cx from 'clsx';
import cellClasses from '@/ui/table/cell.module.css';
import { createContext, useContext } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { formatMskShort, formatRub } from '@/domain/format';
import type { SortKey } from '@/domain/queue';
import { ru, SOURCE_LABEL, SOURCE_SHORT, STATUS_LABEL, VENDOR_LABEL } from '@/i18n/ru';
import type { TenderStatus, TenderSummary } from '@/model/tender';
import { RowActions, type TableColumnMeta } from '@/ui/table';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS, TruncatedText, useTruncated } from '@/ui/truncated-text';
import { DeadlineCell } from './DeadlineCell';
import { NmcCell } from './NmcCell';
import { scoreText, ScoreTag } from './ScoreTag';
import { StatusCell } from './StatusCell';
import classes from './list.module.css';

export type ListColumnId =
  | 'score'
  | 'title'
  | 'vendors'
  | 'customer'
  | 'source'
  | 'deadline'
  | 'nmc'
  | 'offer'
  | 'status'
  | 'actions';

/** One column of the list: header, width, sort key and the plain text the export writes for it. */
export type ListColumnSpec = {
  id: ListColumnId;
  header: string;
  width?: number;
  /** For the flexible column: it never gets narrower than this. */
  minWidth?: number;
  /** Header and cells centred in the column. */
  align?: 'center';
  /** Share of the spare room of a wide window this column takes (see `TableColumnMeta.grow`). */
  grow?: number;
  /** Tooltip of the header label. */
  headerTip?: string;
  sortKey?: SortKey;
  /** The value as the table shows it, as plain text (used by the xlsx export). */
  text: (t: TenderSummary) => string;
};

const c = ru.list.columns;

/**
 * The columns in table order (R5). Single source for the table header, the sort keys and the export.
 * Widths (px) are tuned so that the table fits the container with no horizontal scroll at 1280 (sidebar expanded)
 * and wider: «Номер и название» is the flexible column and takes what the rest leaves. «Срок подачи» is sized for
 * «ДД.ММ.ГГГГ ЧЧ:ММ» (113 px of text + 16 px of cell padding); «НМЦ» and «ЦКП» take part of the spare room (`grow`) so that
 * «99 999 999,99 ₽» and «9 989 999 990,01 ₽» fit whole from 1440 on; at 1280 a long amount is cut with an ellipsis and a tooltip
 * (НМЦ and ЦКП alike), never in the middle of the digits. Every sortable header fits its column width except «Номер и название»
 * (the flexible column: its header is cut with an ellipsis when the column is at its floor, 1280 with the sidebar expanded).
 */
export const LIST_COLUMNS: ListColumnSpec[] = [
  { id: 'score', header: c.score, width: 68, align: 'center', sortKey: 'score', text: (t) => scoreText(t.score) },
  { id: 'title', header: c.title, minWidth: 100, sortKey: 'title', text: (t) => `${t.listings[0].number} ${t.title}` },
  { id: 'vendors', header: c.vendors, width: 86, grow: 0.08, sortKey: 'vendor', text: (t) => t.vendors.map((v) => VENDOR_LABEL[v]).join(', ') },
  { id: 'customer', header: c.customer, width: 99, grow: 0.08, sortKey: 'customer', text: (t) => t.customer.name },
  { id: 'source', header: c.source, width: 108, grow: 0.03, sortKey: 'source', text: (t) => SOURCE_SHORT[t.listings[0].source] },
  { id: 'deadline', header: c.deadline, width: 130, sortKey: 'deadline', text: (t) => formatMskShort(t.deadlineAt) },
  { id: 'nmc', header: c.nmc, width: 110, grow: 0.22, sortKey: 'nmc', text: (t) => formatRub(t.nmc.amountRub, t.nmc.state) },
  { id: 'offer', header: c.offer, width: 110, grow: 0.21, headerTip: ru.list.offerTip, sortKey: 'offer', text: (t) => (t.offerRub === null ? '' : formatRub(t.offerRub, 'known')) },
  { id: 'status', header: c.status, width: 170, sortKey: 'status', text: (t) => STATUS_LABEL[t.status] },
];

/** The trailing column: delete on row hover; 32 px button + 24 px at the end: the 12 px scrollbar (2 px from the edge) and 10 px of air.  Not exported to xlsx. */
const ACTIONS_WIDTH = 56;

export const SORT_KEY_BY_COLUMN: Partial<Record<string, SortKey>> = Object.fromEntries(
  LIST_COLUMNS.filter((col) => col.sortKey).map((col) => [col.id, col.sortKey]),
);

export type ColumnContext = {
  now: Date;
  /** Optimistic statuses of rows whose change is in flight. */
  pendingStatus: Record<string, TenderStatus>;
  commentsOpenId: string | null;
  /** `from` is the status shown in the row when the new one was chosen. */
  onStatusChange: (id: string, status: TenderStatus, from: TenderStatus) => void;
  onToggleComments: (id: string) => void;
  /** Saves the current list position before navigation to a card. */
  onBeforeOpenTender: () => void;
  /** Asks the page to delete the tender (it confirms first). */
  onDelete: (tender: TenderSummary) => void;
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
  onBeforeOpenTender: () => undefined,
  onDelete: () => undefined,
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
      saving={t.id in ctx.pendingStatus}
      onStatusChange={ctx.onStatusChange}
      onToggleComments={ctx.onToggleComments}
    />
  );
}

function VendorsCell({ vendors }: { vendors: TenderSummary['vendors'] }) {
  const { ref, truncated, measure } = useTruncated<HTMLSpanElement>();
  if (vendors.length === 0) return null;
  const names = vendors.map((v) => VENDOR_LABEL[v]);
  const more = names.length - 1;
  return (
    // One element: the first vendor (truncated) and «+N» in the same tag. The tooltip lists all vendors, one per line.
    <Tooltip
      {...CELL_TOOLTIP_PROPS}
      label={
        <div data-testid="vendors-tip">
          {names.map((n) => (
            <div key={n}>{n}</div>
          ))}
        </div>
      }
      disabled={more === 0 && !truncated}
    >
      <span className={cx(cellClasses.priority, classes.vendorTag)} data-testid="vendors-cell" onMouseEnter={measure} onFocus={measure} tabIndex={more > 0 ? 0 : undefined}>
        <span ref={ref} className={classes.vendorName}>
          {names[0]}
        </span>
        {more > 0 && <span className={classes.vendorMore}>{ru.list.vendorMore(more)}</span>}
      </span>
    </Tooltip>
  );
}

function ActionsConnected({ t }: { t: TenderSummary }) {
  const { onDelete } = useContext(ListColumnContext);
  return <RowActions deleteLabel={ru.list.delete.action(t.listings[0].number)} onDelete={() => onDelete(t)} />;
}

function TitleConnected({ t }: { t: TenderSummary }) {
  const { onBeforeOpenTender } = useContext(ListColumnContext);
  return (
    <div className={classes.titleCell}>
      <TruncatedText className={classes.number}>{t.listings[0].number}</TruncatedText>
      <TruncatedText
        as={Link}
        href={`/tenders/${t.id}`}
        className={classes.titleLink}
        onClick={(event: React.MouseEvent) => {
          event.stopPropagation();
          onBeforeOpenTender();
        }}
      >
        {t.title}
      </TruncatedText>
    </div>
  );
}

const CELLS: Record<Exclude<ListColumnId, 'actions'>, (t: TenderSummary) => React.ReactNode> = {
  score: (t) => <ScoreTag score={t.score} conditions={t.scoreConditions} explanation={t.scoreExplanation} />,
  title: (t) => <TitleConnected t={t} />,
  vendors: (t) => <VendorsCell vendors={t.vendors} />,
  customer: (t) => <TruncatedText>{t.customer.name}</TruncatedText>,
  source: (t) => <TruncatedText label={SOURCE_LABEL[t.listings[0].source]}>{SOURCE_SHORT[t.listings[0].source]}</TruncatedText>,
  deadline: (t) => <DeadlineConnected t={t} />,
  nmc: (t) => <NmcCell nmc={t.nmc} />,
  offer: (t) => (t.offerRub === null ? null : <TruncatedText data-testid="offer-cell" className={classes.offer}>{formatRub(t.offerRub, 'known')}</TruncatedText>),
  status: (t) => <StatusConnected t={t} />,
};

/** TanStack column definitions for the list table: the data columns in LIST_COLUMNS order, then the actions column. */
export function buildTableColumns(): ColumnDef<TenderSummary, unknown>[] {
  const data: ColumnDef<TenderSummary, unknown>[] = LIST_COLUMNS.map((spec) => ({
    id: spec.id,
    header: spec.header,
    meta: { width: spec.width, sortable: !!spec.sortKey, align: spec.align, grow: spec.grow, headerTooltip: spec.headerTip } satisfies TableColumnMeta,
    cell: ({ row }) => CELLS[spec.id as Exclude<ListColumnId, 'actions'>](row.original),
  }));
  data.push({
    id: 'actions',
    header: '',
    meta: { width: ACTIONS_WIDTH, actions: true } satisfies TableColumnMeta,
    cell: ({ row }) => <ActionsConnected t={row.original} />,
  });
  return data;
}

/** The table never gets narrower than its fixed columns plus the minimum of the flexible one. */
export const LIST_MIN_WIDTH = LIST_COLUMNS.reduce((sum, c) => sum + (c.width ?? c.minWidth ?? 0), ACTIONS_WIDTH);
