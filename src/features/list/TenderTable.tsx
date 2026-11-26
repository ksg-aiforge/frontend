import { Anchor, Button, Loader } from '@mantine/core';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { DeadlineCell } from '@/components/DeadlineCell';
import { DemoBadge } from '@/components/DemoNotice';
import { NmcCell } from '@/components/NmcCell';
import { PriorityTag } from '@/components/PriorityTag';
import { SourceBadge } from '@/components/SourceBadge';
import { StatusTag } from '@/components/StatusTag';
import type { SortKey } from '@/domain/queue';
import { isHttpUrl } from '@/domain/url';
import { RECOMMENDATION_LABEL, ru, VENDOR_LABEL } from '@/i18n/ru';
import type { TenderSummary } from '@/model/tender';
import { COLUMN_WIDTHS } from './layout';
import classes from './list.module.css';

export type Sort = { key: SortKey; dir: 'asc' | 'desc' } | null;

type Props = {
  items: TenderSummary[];
  now: Date;
  sort: Sort;
  onSort: (key: SortKey) => void;
  onOpen: (id: string) => void;
  state?: 'loading' | 'error' | 'ready';
  onRetry?: () => void;
};

const MAX_VENDOR_TAGS = 2;
const col = createColumnHelper<TenderSummary>();

type Meta = { sortKey?: SortKey; width?: number };

function columns(now: Date) {
  const c = ru.list.columns;
  return [
    col.display({
      id: 'score',
      header: c.score,
      meta: { sortKey: 'score', width: COLUMN_WIDTHS.score } satisfies Meta,
      cell: ({ row: { original: t } }) => (
        <PriorityTag
          score={t.score}
          conditions={t.scoreConditions}
          explanation={t.scoreExplanation}
        />
      ),
    }),
    col.display({
      id: 'source',
      header: c.source,
      meta: { width: COLUMN_WIDTHS.source } satisfies Meta,
      cell: ({ row: { original: t } }) => <SourceBadge source={t.listings[0].source} />,
    }),
    col.display({
      id: 'title',
      header: c.title,
      meta: { sortKey: 'title' } satisfies Meta,
      cell: ({ row: { original: t } }) => (
        <div>
          <div className={classes.number}>
            {t.listings[0].number} {t.mock && <DemoBadge />}
          </div>
          {isHttpUrl(t.listings[0].url) ? (
            <Anchor
              href={t.listings[0].url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className={classes.truncate}
              display="block"
              title={t.title}
            >
              {t.title}
            </Anchor>
          ) : (
            <div className={classes.truncate} title={t.title}>
              {t.title}
            </div>
          )}
        </div>
      ),
    }),
    col.display({
      id: 'customer',
      header: c.customer,
      meta: { width: COLUMN_WIDTHS.customer } satisfies Meta,
      cell: ({ row: { original: t } }) => (
        <div className={classes.truncate} title={t.customer.name}>
          {t.customer.name}
        </div>
      ),
    }),
    col.display({
      id: 'nmc',
      header: c.nmc,
      meta: { sortKey: 'nmc', width: COLUMN_WIDTHS.nmc } satisfies Meta,
      cell: ({ row: { original: t } }) => <NmcCell nmc={t.nmc} />,
    }),
    col.display({
      id: 'deadline',
      header: c.deadline,
      meta: { sortKey: 'deadline', width: COLUMN_WIDTHS.deadline } satisfies Meta,
      cell: ({ row: { original: t } }) => (
        <DeadlineCell
          deadlineAt={t.deadlineAt}
          verified={t.deadlineTzVerified}
          mayExtend={t.mayExtend}
          now={now}
        />
      ),
    }),
    col.display({
      id: 'status',
      header: c.status,
      meta: { sortKey: 'status', width: COLUMN_WIDTHS.status } satisfies Meta,
      cell: ({ row: { original: t } }) => <StatusTag status={t.status} />,
    }),
    col.display({
      id: 'vendors',
      header: c.vendors,
      meta: { width: COLUMN_WIDTHS.vendors } satisfies Meta,
      cell: ({ row: { original: t } }) => (
        <div className={classes.vendors} data-testid="vendors-cell">
          {t.vendors.slice(0, MAX_VENDOR_TAGS).map((v) => (
            <span key={v} className={classes.number}>
              {VENDOR_LABEL[v]}
            </span>
          ))}
          {t.vendors.length > MAX_VENDOR_TAGS && (
            <span className={classes.number}>
              {ru.list.vendorMore(t.vendors.length - MAX_VENDOR_TAGS)}
            </span>
          )}
        </div>
      ),
    }),
    col.display({
      id: 'risks',
      header: c.risks,
      meta: { width: COLUMN_WIDTHS.risks } satisfies Meta,
      cell: ({ row: { original: t } }) =>
        t.risks.length > 0 ? (
          <div className={classes.truncate} title={t.risks.join('; ')}>
            {t.risks[0]}
            {t.risks.length > 1 && ` ${ru.list.vendorMore(t.risks.length - 1)}`}
          </div>
        ) : null,
    }),
    col.display({
      id: 'recommendation',
      header: c.recommendation,
      meta: { width: COLUMN_WIDTHS.recommendation } satisfies Meta,
      cell: ({ row: { original: t } }) => (
        <div className={classes.truncate} title={RECOMMENDATION_LABEL[t.recommendation]}>
          {RECOMMENDATION_LABEL[t.recommendation]}
        </div>
      ),
    }),
  ];
}

const ARROW = { asc: ' ↑', desc: ' ↓' } as const;

export function TenderTable({ items, now, sort, onSort, onOpen, state = 'ready', onRetry }: Props) {
  const table = useReactTable({
    data: items,
    columns: columns(now),
    getCoreRowModel: getCoreRowModel(),
    getRowId: (t) => t.id,
    manualSorting: true,
  });

  return (
    <>
      <table className={classes.table}>
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => {
                const meta = h.column.columnDef.meta as Meta;
                const active = meta.sortKey && sort?.key === meta.sortKey ? sort.dir : null;
                return (
                  <th
                    key={h.id}
                    style={{ width: meta.width }}
                    data-sortable={meta.sortKey ? '' : undefined}
                    aria-sort={
                      active ? (active === 'asc' ? 'ascending' : 'descending') : undefined
                    }
                  >
                    {meta.sortKey ? (
                      <button
                        type="button"
                        className={classes.sortButton}
                        onClick={() => onSort(meta.sortKey!)}
                      >
                        {flexRender(h.column.columnDef.header, h.getContext())}
                        {active && ARROW[active]}
                      </button>
                    ) : (
                      flexRender(h.column.columnDef.header, h.getContext())
                    )}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr
              key={row.id}
              className={classes.row}
              tabIndex={0}
              onClick={() => onOpen(row.original.id)}
              onKeyDown={(e) => {
                // Only the row itself: Enter/Space on inner links and buttons keep their own meaning.
                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onOpen(row.original.id);
                }
              }}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {state === 'loading' && (
        <div className={classes.empty}>
          <Loader size="sm" /> <span>{ru.list.loading}</span>
        </div>
      )}
      {state === 'error' && (
        <div className={classes.empty}>
          <div>{ru.list.error}</div>
          <Button variant="default" mt="xs" onClick={onRetry}>
            {ru.list.retry}
          </Button>
        </div>
      )}
      {state === 'ready' && items.length === 0 && (
        <div className={classes.empty}>{ru.list.empty}</div>
      )}
    </>
  );
}
