import React, { useCallback, useEffect, useRef, useState } from 'react';
import cx from 'clsx';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Box, ScrollArea, Table as MantineTable } from '@mantine/core';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { IconArrowDown, IconArrowUp, IconGripVertical } from '@tabler/icons-react';
import { Text } from '../text';
import { Tooltip } from '../tooltip';
import { CELL_TOOLTIP_PROPS } from '../truncated-text';
import { Skeleton } from '../skeleton';
import { useRowDnD, DropPosition } from './useRowDnD';
import classes from './table.module.css';
import headerClasses from './header.module.css';
import rowClasses from './row.module.css';
import cellClasses from './cell.module.css';

/**
 * Markup + CSS ported from Dealmate `libs/shared-components/src/lib/table` (table, header, row,
 * cell modules, class names, `data-density`, grip gutter, sticky totals footer); logic
 * re-implemented as a thin generic TanStack table (see src/ui/PORTED.md, Amendment A item 1).
 */
export interface TableColumnMeta {
  alignRight?: boolean;
  /** Fixed width in px; columns without it share the rest (layout="fixed"). */
  width?: number;
  /** The header toggles sorting through `onSort(column.id)`. */
  sortable?: boolean;
  /** Header and cells are centred in the column (the first column then drops its 22px inset). */
  align?: 'center';
  /** Tooltip of the header label. */
  headerTooltip?: string;
  /**
   * Share (0-1) of the room the container has beyond `minWidth` that this column takes on top of its `width`
   * (`growWidth`). The columns without `width` split what is left; with no `minWidth` nothing grows.
   */
  grow?: number;
  /** Row actions column (shown on row hover): not a data column, so it takes none of the edge insets. */
  actions?: boolean;
}

export interface TableProps<T> {
  columns: ColumnDef<T, any>[];
  data: T[];
  getRowId: (row: T) => string;
  density?: 'compact';
  onRowClick?: (row: T) => void;
  /** Called with the indices after the drop (the row moves from `fromIndex` to `toIndex`). */
  reorderRow?: (fromIndex: number, toIndex: number) => void;
  totalsRow?: {
    label: string;
    values: Record<string, string>;
    labelColspan: number;
  };
  emptyText: string;
  loading?: boolean;
  /** Controlled server-side sort: the column id and direction shown in the header. */
  sort?: { id: string; dir: 'asc' | 'desc' } | null;
  onSort?: (columnId: string) => void;
  /** Minimal table width in px: a narrower container scrolls horizontally inside the table instead of squeezing columns. */
  minWidth?: number;
}

/** Index the dragged row ends up at when dropped before/after `target`. */
export const moveTarget = (from: number, target: number, position: 'before' | 'after') =>
  position === 'before'
    ? from < target ? target - 1 : target
    : from < target ? target : target + 1;

/** Width of a column that takes `grow` of the `extra` px the container has beyond the table's minimum. */
export const growWidth = (base: number, grow: number | undefined, extra: number): number =>
  base + (grow ? Math.floor(Math.max(0, extra) * grow) : 0);

const metaOf = (def: ColumnDef<any, any>) => (def.meta ?? {}) as TableColumnMeta;

interface BodyRowProps {
  id: string;
  index: number;
  children: React.ReactNode;
  reorderRow?: (fromIndex: number, toIndex: number) => void;
  onClick?: () => void;
}

const BodyRow = ({ id, index, children, reorderRow, onClick }: BodyRowProps) => {
  const handleDrop = useCallback(
    (from: number, target: number, position: DropPosition) => {
      if (!reorderRow) return;
      const to = moveTarget(from, target, position);
      if (to !== from) reorderRow(from, to);
    },
    [reorderRow],
  );
  const { combinedRef, isOver, isAfter, isBefore, dragRef, isDragging } = useRowDnD(
    { id, index },
    handleDrop,
  );
  return (
    <MantineTable.Tr
      ref={combinedRef}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              // Only when the row itself has focus, not an input/button inside it.
              if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cx(rowClasses.row, onClick && rowClasses.list, {
        [rowClasses.highlightFull]: isDragging,
        [rowClasses.highlightBorders]: !isDragging && isOver && !isAfter && !isBefore,
        [rowClasses.highlightTop]: !isDragging && isOver && isBefore,
        [rowClasses.highlightBottom]: !isDragging && isOver && isAfter,
        [rowClasses.dragging]: isDragging,
      })}
    >
      {reorderRow && (
        // data-dnd-grip: hook for cell.module.css (first data cell must not add its own inset).
        <MantineTable.Td
          data-dnd-grip
          className={rowClasses.dndGrip}
          onClick={(e) => e.stopPropagation()}
        >
          <div ref={(el) => { dragRef(el); }}>
            <IconGripVertical stroke={1} width={16} />
          </div>
        </MantineTable.Td>
      )}
      {children}
    </MantineTable.Tr>
  );
};

export function Table<T>({
  columns,
  data,
  getRowId,
  density,
  onRowClick,
  reorderRow,
  totalsRow,
  emptyText,
  loading,
  sort,
  onSort,
  minWidth,
}: TableProps<T>) {
  const table = useReactTable({ columns, data, getRowId, getCoreRowModel: getCoreRowModel() });
  const rows = table.getRowModel().rows;
  const headers = table.getFlatHeaders();
  const labelColspan = totalsRow?.labelColspan ?? 1;

  // The room beyond `minWidth` goes to the columns that `grow`, so a wide window does not leave them truncated.
  const rootRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || !minWidth || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, [minWidth]);
  const extra = minWidth ? containerWidth - minWidth : 0;

  const content = (
    <div ref={rootRef} className={classes.ScrollContainer}>
      <ScrollArea h="100%">
        <MantineTable
          layout="fixed"
          withRowBorders={false}
          verticalSpacing="md"
          data-density={density}
          style={{ width: 'calc(100% - 1px)', minWidth }}
        >
          <MantineTable.Thead className={classes.tableHeader}>
            <MantineTable.Tr>
              {reorderRow && (
                <MantineTable.Th data-dnd-grip className={classes.headerDndPlaceholder} />
              )}
              {headers.map((header, index) => {
                const meta = metaOf(header.column.columnDef);
                const active = sort?.id === header.column.id ? sort.dir : null;
                const sortable = !!meta.sortable && !!onSort;
                const centered = meta.align === 'center';
                const label = (
                  <Box
                    className={headerClasses.titleLabel}
                    style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    <Text
                      size="s"
                      fw={500}
                      c="var(--mantine-color-ink-3)"
                      style={{
                        display: 'inline',
                        whiteSpace: 'nowrap',
                        fontSize: '11.5px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </Text>
                  </Box>
                );
                return (
                  <MantineTable.Th
                    key={header.id}
                    className={cx(headerClasses.header, {
                      [headerClasses.firstDataColumn]: index === 0,
                      [headerClasses.lastDataColumn]: index === headers.length - 1 && !meta.actions,
                      [headerClasses.centered]: centered,
                    })}
                    style={{ width: meta.width ? `${growWidth(meta.width, meta.grow, extra)}px` : undefined }}
                    aria-sort={active ? (active === 'asc' ? 'ascending' : 'descending') : undefined}
                  >
                    <Box
                      component={sortable ? 'button' : 'div'}
                      type={sortable ? 'button' : undefined}
                      onClick={sortable ? () => onSort(header.column.id) : undefined}
                      className={cx(headerClasses.titleContainer, { [headerClasses.titleCentered]: centered && sortable })}
                      style={{
                        marginLeft: meta.alignRight ? 'auto' : undefined,
                        ...(sortable
                          ? { cursor: 'pointer', background: 'none', border: 0, font: 'inherit' }
                          : null),
                      }}
                    >
                      {meta.headerTooltip ? (
                        <Tooltip {...CELL_TOOLTIP_PROPS} position="top" label={meta.headerTooltip}>
                          {label}
                        </Tooltip>
                      ) : (
                        label
                      )}
                      {/* The arrow's room is always reserved (the svg is only hidden), so a header never clips or jumps. */}
                      {sortable && (
                        <span className={headerClasses.sortIconContainer}>
                          {active === 'desc' ? (
                            <IconArrowDown size={12} stroke={2} className={cx(headerClasses.sortIcon, headerClasses.visible)} />
                          ) : (
                            <IconArrowUp
                              size={12}
                              stroke={2}
                              className={cx(headerClasses.sortIcon, active && headerClasses.visible)}
                            />
                          )}
                        </span>
                      )}
                    </Box>
                  </MantineTable.Th>
                );
              })}
            </MantineTable.Tr>
          </MantineTable.Thead>
          <MantineTable.Tbody style={{ borderTop: '1px solid var(--table-border-color)' }}>
            {rows.map((row) => (
              <BodyRow
                key={row.id}
                id={row.id}
                index={row.index}
                reorderRow={reorderRow}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              >
                {row.getVisibleCells().map((cell, index, cells) => {
                  const meta = metaOf(cell.column.columnDef);
                  return (
                    <MantineTable.Td
                      key={cell.id}
                      className={cx(cellClasses.cell, {
                        [cellClasses.firstDataCell]: index === 0,
                        [cellClasses.lastDataCell]: index === cells.length - 1 && !meta.actions,
                        [cellClasses.centerCell]: meta.align === 'center',
                        [cellClasses.actionsCell]: meta.actions,
                      })}
                      style={{ textAlign: meta.alignRight ? 'right' : meta.align === 'center' ? 'center' : undefined }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </MantineTable.Td>
                  );
                })}
              </BodyRow>
            ))}
            {loading &&
              rows.length === 0 &&
              Array.from({ length: 6 }).map((_, i) => (
                <MantineTable.Tr key={`skeleton-${i}`} className={classes.skeletonRow}>
                  <MantineTable.Td colSpan={headers.length + (reorderRow ? 1 : 0)}>
                    <div className={classes.skeletonBar}>
                      <Skeleton />
                    </div>
                  </MantineTable.Td>
                </MantineTable.Tr>
              ))}
          </MantineTable.Tbody>
          {totalsRow && (
            <MantineTable.Tfoot className={classes.footer}>
              <MantineTable.Tr>
                {reorderRow && <MantineTable.Td className={classes.dndGutterCover} />}
                <MantineTable.Td colSpan={labelColspan}>
                  <Text size="m" fw={600}>
                    {totalsRow.label}
                  </Text>
                </MantineTable.Td>
                {headers.slice(labelColspan).map((header) => (
                  <MantineTable.Td
                    key={header.id}
                    style={{
                      textAlign: metaOf(header.column.columnDef).alignRight ? 'right' : 'left',
                    }}
                  >
                    <Text size="m" fw={600}>
                      {totalsRow.values[header.column.id] ?? ''}
                    </Text>
                  </MantineTable.Td>
                ))}
              </MantineTable.Tr>
            </MantineTable.Tfoot>
          )}
        </MantineTable>
        {!rows.length && !loading && (
          <Box className={classes.emptyState} w="100%">
            <Text size="xl" style={{ whiteSpace: 'pre-line' }}>
              {emptyText}
            </Text>
          </Box>
        )}
      </ScrollArea>
    </div>
  );

  // The row hook always runs, so the provider is always mounted (rows without reorderRow render no grip).
  return <DndProvider backend={HTML5Backend}>{content}</DndProvider>;
}
