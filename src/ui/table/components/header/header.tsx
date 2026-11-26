import React, { useMemo, useRef, useState } from 'react';
import cx from 'clsx';
import { flexRender, Header as HeaderType } from '@tanstack/react-table';
import { Box, Flex, Table as MantineTable } from '@mantine/core';
import { HoverCard } from '../../../hover-card';
import { Text } from '../../../text';
import classes from './header.module.css';
import { IconArrowUp, IconArrowDown } from '@tabler/icons-react';
import {
  ICatalogFilter,
  ICatalogFilters,
  ColumnFilterType,
  ColumnDataType,
} from '../../../dto';
import { useTableContext } from '../../context/table-context';
import { isFixedWidthColumn, resolveCellVariant } from '../../helpers';
import {
  ColumnFilterInput,
  ColumnFilterCheckbox,
  ColumnFilterAutocomplete,
  ColumnFilterRange,
  ColumnFilterMultiselectCheckbox,
} from '../column-filter';

export interface HeaderProps extends HeaderType<any, unknown> {
  onClick: (header: HeaderType<any, unknown>) => void;
  pinFirstColumn?: boolean;
  firstColumnWidth?: number;
  filters?: ICatalogFilters;
  filter?: ICatalogFilter;
  onFilterChange?: (columnId: string, values: string[]) => void;
  onFetchFilterValues?: (columnId: string, searchQuery: string) => void;
  columnFilters?: Record<string, string[] | boolean[]>;
  setSelectedCells: React.Dispatch<React.SetStateAction<string[]>>;
  enableColumnResize?: boolean;
  // Позиция среди заголовков колонок данных (без чекбокса/DnD-ушка) и
  // признак «хотя бы у одной строки есть href» — вместе с resolveCellVariant
  // решают, каким колонкам в списковом режиме давать фиксированную ширину
  // (спека 2026-09-16 §8.5, C2).
  isFirstDataColumn?: boolean;
  isLastDataColumn?: boolean;
  rowHasHref?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onClick,
  pinFirstColumn,
  firstColumnWidth,
  filters,
  filter,
  onFilterChange,
  onFetchFilterValues,
  columnFilters = {},
  setSelectedCells,
  enableColumnResize,
  isFirstDataColumn,
  isLastDataColumn,
  rowHasHref,
  ...header
}) => {
  const { cellBorders } = useTableContext();
  const canSort = header.getContext().column.getCanSort();
  const isSorted = header.getContext().column.getIsSorted();
  const refChild = useRef<HTMLDivElement>(null);
  const refParent = useRef<HTMLDivElement>(null);

  const column: any = header.column.columnDef;
  const columnId = header.column.id;
  // Полный текст заголовка — нативный title (fallback к HoverCard, который
  // может не успеть измерить переполнение однострочного ellipsis).
  const headerLabel =
    (flexRender(
      header.column.columnDef.header,
      header.getContext(),
    ) as string) || '';

  const columnFilterData = useMemo(() => {
    return filters?.find((f: any) => f.id === columnId);
  }, [filters, columnId]);

  const hasFilter = !!columnFilterData?.options?.length;
  const activeFilterValues = (filter?.[columnId] || []) as any;
  const activeFilterValue = Array.isArray(activeFilterValues)
    ? activeFilterValues[0] || ''
    : activeFilterValues || '';
  const hasActiveFilter =
    !!activeFilterValue ||
    (Array.isArray(activeFilterValues) && !!activeFilterValues.length);
  const enableColumnFilter = !!onFilterChange;

  const headerContentWidth = useMemo(() => {
    const summaryHeader = header
      .getContext()
      .table.getFooterGroups()[0]
      .headers.find(({ id }) => id === column.id);
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    //@ts-ignore
    const summaryValue = summaryHeader?.column?.columnDef?.footer?.label;

    return summaryValue?.length ? summaryValue.length * 12 : null;
  }, [column.id, header]);

  const width = useMemo(
    () =>
      header.getSize() < Number(headerContentWidth)
        ? headerContentWidth
        : header.getSize(),
    [header, headerContentWidth],
  );

  const headerWidth = useMemo(
    () => (Number(width) > header.getSize() ? width : header.getSize()),
    [header, width],
  );

  // Заголовок больше не переносится (спека §8.5: одна строка + ellipsis),
  // поэтому переполнение всегда меряется по ширине.
  const disabledHoverCard = useMemo(
    () =>
      refParent?.current && refChild?.current
        ? Number(refParent?.current?.offsetWidth) + 1 >=
          Number(refChild?.current?.offsetWidth)
        : true,
    [refParent?.current, refChild?.current],
  );

  // Списковый режим (C2, спека §8.5): ширину получают только колонки
  // фиксированного вида — number/date/mono и служебная «actions». Текст и
  // secondary ширины не получают и делят остаток (`layout="fixed"` не
  // меняется — это единственное, что определяет их фактическую ширину).
  // Режим с ресайзом колонок (детали спецификаций) не трогаем вовсе.
  const columnVariant = resolveCellVariant(
    { id: columnId, data_type: column.data_type, color: column.color },
    { rowHasHref, isFirstDataColumn },
  );
  // Бейдж/статус — тоже фиксированной ширины (S7, задача 17): по виду ячейки
  // это «текст» (нет спец-цвета), но чипу нельзя делить остаток с текстовыми
  // колонками — при нехватке места он переносится в 2 строки. Критерий общий
  // с расчётом minTableWidth в table.tsx (P2-2 финального ревью 17.09).
  const isFixedWidth = isFixedWidthColumn(
    { id: columnId, data_type: column.data_type, fixedWidth: column.fixedWidth },
    columnVariant,
  );

  return (
    <MantineTable.Th
      className={cx(classes.header, {
        [classes.pin]: pinFirstColumn,
        [classes.borderedCell]: cellBorders,
        [classes.firstDataColumn]: isFirstDataColumn,
        [classes.lastDataColumn]: isLastDataColumn,
      })}
      style={
        enableColumnResize
          ? {
              width: column?.width
                ? `${headerWidth}px`
                : column?.width || '100%',
            }
          : { width: isFixedWidth ? `${headerWidth}px` : undefined }
      }
    >
      {header.isPlaceholder ? null : (
        <>
          <Box
            className={classes.titleContainer}
            style={{ marginLeft: column.alignRight ? 'auto' : 'unset' }}
            ref={refParent}
            onClick={() =>
              canSort &&
              header.column.toggleSorting(isSorted === 'asc' ? true : false)
            }
          >
            <Box
              className={classes.titleLabel}
              style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              <HoverCard
                disabled={!column.hint && disabledHoverCard}
                alwaysShow={!!column.hint}
                position="top"
                target={
                  <Box
                    className={classes.hoverCardContainer}
                    style={{
                      whiteSpace: 'nowrap',
                    }}
                    onClick={() => onClick(header)}
                  >
                    <Text
                      size="s"
                      fw={500}
                      noWrap
                      c="var(--mantine-color-ink-3)"
                      style={{
                        cursor: canSort || column.hint ? 'pointer' : 'default',
                        pointerEvents: canSort || column.hint ? 'all' : 'none',
                        display: 'inline',
                        fontSize: '11.5px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      <span title={headerLabel}>{headerLabel}</span>
                    </Text>
                  </Box>
                }
                text={column.hint || headerLabel}
              />
            </Box>
            <Flex className={classes.sortIconContainer}>
              {canSort ? (
                <Box>
                  {{
                    desc: (
                      <IconArrowDown
                        size={12}
                        style={{
                          color: `var(--mantine-color-${
                            isSorted ? 'dark-3' : 'dark-2'
                          })`,
                        }}
                        className={cx(
                          classes.sortIcon,
                          isSorted && classes.visible,
                        )}
                      />
                    ),
                    asc: (
                      <IconArrowUp
                        size={12}
                        style={{
                          color: `var(--mantine-color-${
                            isSorted ? 'dark-3' : 'dark-2'
                          })`,
                        }}
                        className={cx(
                          classes.sortIcon,
                          isSorted && classes.visible,
                        )}
                      />
                    ),
                  }[header.column.getIsSorted() || ('asc' as string)] ?? null}
                </Box>
              ) : null}
              {enableColumnFilter ? (
                <>
                  {column.filter_type === ColumnFilterType.CHECKBOX && (
                    <ColumnFilterCheckbox
                      columnId={columnId}
                      hasActiveFilter={hasActiveFilter}
                      activeFilterValues={activeFilterValues as string[]}
                      onFilterChange={onFilterChange}
                    />
                  )}
                  {column.filter_type === ColumnFilterType.AUTOCOMPLETE && (
                    <ColumnFilterAutocomplete
                      columnId={columnId}
                      hasActiveFilter={hasActiveFilter}
                      activeFilterValues={activeFilterValues as string[]}
                      onFilterChange={onFilterChange}
                      onFetchFilterValues={onFetchFilterValues || (() => {})}
                      currentFilters={columnFilters[columnId] as string[]}
                      options={column.options || undefined}
                    />
                  )}
                  {column.filter_type === ColumnFilterType.INPUT && (
                    <ColumnFilterInput
                      columnLabel={
                        columnFilterData?.label || (column.header as string)
                      }
                      columnId={columnId}
                      hasActiveFilter={!!activeFilterValue}
                      onFilterChange={onFilterChange}
                      activeFilterValue={activeFilterValue}
                    />
                  )}
                  {column.filter_type === ColumnFilterType.RANGE && (
                    <ColumnFilterRange
                      columnLabel={
                        columnFilterData?.label || (column.header as string)
                      }
                      columnId={columnId}
                      onFilterChange={onFilterChange as any}
                      activeFilterValue={activeFilterValue}
                    />
                  )}
                  {column.filter_type === ColumnFilterType.MULTISELECT && (
                    <ColumnFilterMultiselectCheckbox
                      columnId={columnId}
                      hasActiveFilter={hasActiveFilter}
                      activeFilterValues={activeFilterValues as string[]}
                      onFilterChange={onFilterChange}
                      options={column.options || []}
                    />
                  )}
                </>
              ) : null}
            </Flex>
          </Box>
          <Text size={'s'} className={classes.description}>
            {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
            {/* @ts-ignore */}
            {header.column.columnDef.description}
          </Text>
        </>
      )}
      {enableColumnResize && !header.isPlaceholder && (
        <span
          role="separator"
          aria-orientation="vertical"
          title="Потяните, чтобы изменить ширину колонки"
          onMouseDown={header.getResizeHandler()}
          onTouchStart={header.getResizeHandler()}
          className={cx(classes.resizer, {
            [classes.resizerActive]: header.column.getIsResizing(),
          })}
        />
      )}
    </MantineTable.Th>
  );
};
