import { Box, Table as MantineTable, ScrollArea } from '@mantine/core';
import { Header as HeaderType } from '@tanstack/react-table';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { TableProps } from './table.types';
import { Row } from './components/row/row';
import { Checkbox } from '../checkbox';
import { Skeleton } from '../skeleton';
import { Text } from '../text';
import { Header } from './components/header/header';
import classes from './table.module.css';
import { TableCell } from './components/cell/table-cell';
import { TableContextProvider, useTableContext } from './context/table-context';
import { useScrollContainerHeight } from '../utils/useScrollContainerHeight';
import { useClickOutside } from '@mantine/hooks';
import { ColumnDataType, ColumnInputType } from '../dto';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { HeaderDndPlaceholder } from './components/header/header-dnd-placeholder';
import { isFixedWidthColumn, resolveCellVariant } from './helpers';

const TableInner: React.FC<TableProps> = React.memo((props) => {
  const {
    columns,
    table,
    filter,
    fetchMore,
    filters,
    onFilterChange,
    onFetchFilterValues,
    columnFilters,
    setSelectedCells,
    selectedCells,
    editingCell,
    emptyText,
    onBlur,
    updateEditingCell,
    setLastCreatedRowId,
    setLocalRowId,
    isLoading,
    mode,
    enableRowSelection,
    rowSelection,
    isRowSelected,
    toggleRowSelected,
    toggleAllCurrentPageSelected,
  } = useTableContext();
  const { reorderRow, dndMode, pinFirstColumn, entitiesToAppend, onAddClick } =
    props;
  const containerRef = useRef<HTMLDivElement>(null);
  const prevPositionRef = useRef({ x: 0, y: 0 });
  // autoHeight/fillHeight отдают высоту самому ScrollArea; хук не форсит высоту контейнера.
  useScrollContainerHeight(containerRef, props.fillHeight || props.autoHeight);

  const [autocompleteRef, setAutocompleteRef] = useState<HTMLDivElement | null>(
    null,
  );
  const [tableRef, setTableRef] = useState<HTMLDivElement | null>(null);
  const [addMenuRef, setAddMenuRef] = useState<HTMLDivElement | null>(null);

  useClickOutside(
    () => {
      if (
        selectedCells?.length &&
        editingCell &&
        selectedCells.includes(editingCell)
      ) {
        const [rowId] = editingCell.split('_');
        const currentRow = table
          .getRowModel()
          .rows.find(({ id }) => id === rowId);
        const currentCell: any = currentRow
          ?.getVisibleCells()
          ?.find((cell) => cell.id === editingCell);

        currentCell && onBlur?.(currentCell);
        if (
          currentCell?.column?.columnDef?.input_type === ColumnInputType.SELECT
        ) {
          return;
        }
      }
      setSelectedCells([]);
      updateEditingCell(null);
      setLastCreatedRowId('');
      setLocalRowId('');
    },
    ['click', 'touchend'],
    [
      ...(autocompleteRef ? [autocompleteRef] : []),
      ...(addMenuRef ? [addMenuRef] : []),
      tableRef,
    ],
  );

  const handleSortClick = useCallback(
    (header: HeaderType<any, any>) => header.column.getToggleSortingHandler(),
    [],
  );

  const { rows } = table.getRowModel();
  // Списковые таблицы (спека §8.5): строки-ссылки — все или ни одной, поэтому
  // достаточно проверить текущую страницу, чтобы решить, что колонка «номер»
  // может определяться href-ом, а не только цветом BFF.
  const rowHasHref = useMemo(
    () => rows.some((row) => !!(row.original as any)?.meta?.href),
    [rows],
  );

  // Ширина контейнера — нужна, чтобы гибкие колонки не гнали таблицу за край
  // (P1-3 финального ревью 17.09, см. ниже).
  const [containerWidth, setContainerWidth] = useState<number>();
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setContainerWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Минимальная ширина списковой таблицы (V5 ревью волны 2, решение
  // контроллера): сумма фикс-колонок (number/date/mono — те же, что получают
  // ширину в header.tsx через общий isFixedWidthColumn, C2, P2-2 финального
  // ревью) + 100 на каждую гибкую (text/secondary). Раньше гибкие колонки
  // тоже считались по своему `minWidth` — у текстовых колонок это иногда
  // полный размер содержимого, и таблица требовала горизонтальную прокрутку
  // там, где по концепции её быть не должно (списки подборов и спецификаций
  // на 1440).
  // Бейдж/статус — тоже фикс-колонка (S7, задача 17, тот же критерий, что в
  // header.tsx).
  // `actions` в сумму не входит (P1-3 финального ревью): её ширину header.tsx
  // задаёт колонке отдельно и независимо от этой суммы, а сами действия часто
  // рисуются оверлеем при hover — раздувать минимальную ширину таблицы под
  // пустую служебную колонку не нужно.
  // Когда фикс + 100·гибких не помещается в контейнер (плотные таблицы вроде
  // «Спецификации» на 1440 при развёрнутом сайдбаре), 100px на гибкую колонку
  // не берём вовсе — они делят между собой остаток ширины через сам
  // `layout="fixed"`, а не гонят таблицу за край горизонтальной прокруткой.
  const FLEXIBLE_COLUMN_MIN_WIDTH = 100;
  const minTableWidth: any = useMemo(() => {
    if (!columns) return undefined;
    let fixedWidthSum = 0;
    let flexibleColumnCount = 0;
    columns.forEach((column, index) => {
      if (column.id === 'actions') return;
      const variant = resolveCellVariant(column, {
        rowHasHref,
        isFirstDataColumn: index === 0,
      });
      if (!isFixedWidthColumn(column, variant)) {
        flexibleColumnCount += 1;
        return;
      }
      const isBadgeColumn =
        column.data_type === ColumnDataType.BADGE ||
        column.data_type === ColumnDataType.STATUS;
      // Бейдж/статус у́же остальных фикс-колонок (150 — тот же дефолт, что
      // у `accessBadge`/`accessStatus` в helpers.ts); у остальных
      // фикс-колонок формула (170) не трогаем — они и так помещались.
      fixedWidthSum += column.minWidth || (isBadgeColumn ? 150 : 170);
    });

    const withFlexible =
      fixedWidthSum + flexibleColumnCount * FLEXIBLE_COLUMN_MIN_WIDTH;
    if (containerWidth && withFlexible > containerWidth) {
      return fixedWidthSum || undefined;
    }
    return withFlexible || undefined;
  }, [columns, rowHasHref, containerWidth]);
  const handleScroll = useCallback(
    (position: { x: number; y: number }) => {
      const prevPosition = prevPositionRef.current;

      // Проверяем, что изменилась ТОЛЬКО Y позиция (вертикальный скролл)
      // Если X тоже изменился - это горизонтальный или диагональный скролл
      if (position.x !== prevPosition.x) {
        prevPositionRef.current = position;
        return; // Игнорируем если есть горизонтальное движение
      }

      // Проверяем что скроллим вниз
      if (position.y <= prevPosition.y) {
        prevPositionRef.current = position;
        return; // Игнорируем скролл вверх
      }

      prevPositionRef.current = position;

      const container = containerRef.current?.querySelector(
        '.mantine-ScrollArea-viewport',
      );
      if (!container) return;

      const { scrollHeight, clientHeight, scrollTop } = container;

      const offset = 2;
      if (scrollHeight - scrollTop - clientHeight < offset) {
        fetchMore && fetchMore();
      }
    },
    [fetchMore],
  );

  const handleDragStart = useCallback(() => {
    setSelectedCells([]);
    updateEditingCell(null);
  }, [updateEditingCell, setSelectedCells]);

  return (
    <DndProvider backend={HTML5Backend}>
      <div
        className={
          props.fillHeight
            ? `${classes.ScrollContainer} ${classes.contained}`
            : classes.ScrollContainer
        }
        ref={containerRef}
        style={{ height: props.fillHeight ? '100%' : undefined }}
      >
        <ScrollArea
          h={props.autoHeight ? undefined : '100%'}
          onScrollPositionChange={handleScroll}
        >
          <MantineTable
            layout="fixed"
            withRowBorders={false}
            verticalSpacing="md"
            // Режим ресайза (детали спецификаций) отмечаем на самой таблице:
            // cell.module.css возвращает по нему вертикальный отступ, который
            // был у ячеек до задачи 5 (P2-9 ревью волны 1).
            data-resize={props.enableColumnResize || undefined}
            data-density={props.density}
            style={{
              width: 'calc(100% - 1px)',
              // C2 плана: min-width — только у списковых таблиц. В режиме ресайза
              // (детали спецификаций) ширины ведёт header.tsx через onColumnResize,
              // и растягивание таблицы под сумму minWidth расходится с сохранённой
              // шириной колонок (P1-2 ревью волны 1).
              minWidth:
                !props.enableColumnResize && minTableWidth
                  ? `${minTableWidth}px`
                  : undefined,
            }}
          >
            <MantineTable.Thead className={classes.tableHeader}>
              <MantineTable.Tr>
                {enableRowSelection && (
                  <MantineTable.Th
                    w={30}
                    style={{ backgroundColor: 'var(--mantine-color-surface-2)' }}
                  >
                    <Checkbox
                      checked={
                        rows.length > 0 &&
                        rows.every((row) => isRowSelected(row.id))
                      }
                      indeterminate={
                        rows.some((row) => isRowSelected(row.id)) &&
                        !rows.every((row) => isRowSelected(row.id))
                      }
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleAllCurrentPageSelected(rows);
                      }}
                    />
                  </MantineTable.Th>
                )}
                {reorderRow && <HeaderDndPlaceholder />}
                {table.getFlatHeaders().map((header, index, headers) => (
                  <Header
                    onClick={handleSortClick}
                    key={header.id}
                    filters={filters}
                    filter={filter}
                    onFilterChange={onFilterChange}
                    onFetchFilterValues={onFetchFilterValues}
                    columnFilters={columnFilters}
                    setSelectedCells={setSelectedCells}
                    enableColumnResize={props.enableColumnResize}
                    isFirstDataColumn={index === 0}
                    isLastDataColumn={index === headers.length - 1}
                    rowHasHref={rowHasHref}
                    {...header}
                  />
                ))}
              </MantineTable.Tr>
            </MantineTable.Thead>
            <MantineTable.Tbody
              ref={setTableRef}
              style={{ borderTop: '1px solid var(--table-border-color)' }}
            >
              {rows.map((row) => (
                <Row
                  key={row.id}
                  table={table}
                  mode={mode}
                  {...row}
                  reorderRow={reorderRow}
                  dndMode={dndMode}
                  onDragStart={handleDragStart}
                  onRowHover={props.onRowHover}
                  pinFirstColumn={pinFirstColumn}
                  isSelected={
                    enableRowSelection ? isRowSelected(row.id) : undefined
                  }
                  onToggleSelected={
                    enableRowSelection
                      ? () => toggleRowSelected(row.id)
                      : undefined
                  }
                >
                  {row.getVisibleCells().map((cell, index) => (
                    <TableCell
                      cell={cell}
                      index={index}
                      key={cell.id}
                      row={row}
                      setAutocompleteRef={setAutocompleteRef}
                    />
                  ))}
                </Row>
              ))}
              {entitiesToAppend && rows.length === 0 && (
                <MantineTable.Tr
                  onClick={() => {
                    if (entitiesToAppend.length > 0 && onAddClick) {
                      onAddClick(entitiesToAppend[0]);
                    }
                  }}
                  style={{
                    cursor: 'pointer',
                  }}
                  className={classes.list}
                >
                  {reorderRow && (
                    <MantineTable.Td className={classes.dndGutterCover} />
                  )}
                  <MantineTable.Td colSpan={table.getFlatHeaders().length}>
                    <Text size="m" c="var(--mantine-color-dark-2)">
                      Создать новую
                    </Text>
                  </MantineTable.Td>
                </MantineTable.Tr>
              )}
              {isLoading && rows.length === 0 && (
                <>
                  {Array.from({ length: 6 }).map((_, index) => (
                    <MantineTable.Tr
                      key={`skeleton-${index}`}
                      className={classes.skeletonRow}
                    >
                      <MantineTable.Td colSpan={columns.length}>
                        {/*
                          Skeleton не пробрасывает пропсы (skeleton.tsx: ...rest
                          нигде не читается) и растягивается на h="100%" —
                          внутри td проценты могут схлопнуться в 0. Оборачиваем
                          в блок с явной пиксельной высотой, чтобы 100% было от
                          чего считать.
                        */}
                        <div className={classes.skeletonBar}>
                          <Skeleton />
                        </div>
                      </MantineTable.Td>
                    </MantineTable.Tr>
                  ))}
                </>
              )}
            </MantineTable.Tbody>
            {props.totalsRow && (
              <MantineTable.Tfoot className={classes.footer}>
                <MantineTable.Tr>
                  {/* лидирующие колонки (выбор строк / reorder) — чтобы футер не съезжал */}
                  {enableRowSelection && <MantineTable.Td />}
                  {reorderRow && (
                    <MantineTable.Td className={classes.dndGutterCover} />
                  )}
                  <MantineTable.Td colSpan={props.totalsRow.labelColspan ?? 1}>
                    <Text size="m" fw={600}>
                      {props.totalsRow.label}
                    </Text>
                  </MantineTable.Td>
                  {columns
                    .slice(props.totalsRow.labelColspan ?? 1)
                    .map((col) => (
                      <MantineTable.Td
                        key={col.id}
                        style={{ textAlign: col.alignRight ? 'right' : 'left' }}
                      >
                        <Text size="m" fw={600}>
                          {props.totalsRow?.values[col.id] ?? ''}
                        </Text>
                      </MantineTable.Td>
                    ))}
                </MantineTable.Tr>
              </MantineTable.Tfoot>
            )}
          </MantineTable>
          {!rows?.length && filter && !isLoading && (
            <Box className={classes.emptyState} w={'100%'}>
              <Text size="xl" style={{ whiteSpace: 'pre-line' }}>
                {emptyText}
              </Text>
            </Box>
          )}
        </ScrollArea>
      </div>
    </DndProvider>
  );
});

export const Table = (props: TableProps) => {
  return (
    <TableContextProvider {...props}>
      <TableInner {...props} />
    </TableContextProvider>
  );
};
