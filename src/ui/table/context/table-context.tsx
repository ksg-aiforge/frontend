import {
  Dispatch,
  FC,
  PropsWithChildren,
  SetStateAction,
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {
  RowSelectionState,
  TableModes,
  TableProps,
  TableScale,
} from '../table.types';
import { v4 as uuidv4 } from '../../utils/uuid';

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getExpandedRowModel,
  ExpandedState,
  ColumnSizingState,
  Table,
  Cell,
  Row,
} from '@tanstack/react-table';
import type { OnChangeFn } from '@tanstack/react-table';
import { DataMeta, ICatalogData, ICatalogMetaData } from '../../dto';
import { generateColumns } from '../helpers';

export const tableContext = createContext<
  {
    selectedCells: string[] | null;
    setSelectedCells: Dispatch<SetStateAction<string[]>>;
    editingCell: string | null;
    updateEditingCell: (value: string | null, keepLocalRowId?: boolean) => void;
    table: Table<ICatalogData>;
    allCells: Cell<ICatalogData, unknown>[];
    fetchMore?: () => void;
    rows: Row<ICatalogData>[];
    mode: TableModes;
    tableScale: TableScale;
    lastCreatedRowId: string;
    setLastCreatedRowId: Dispatch<SetStateAction<string>>;
    localRowId: string;
    setLocalRowId: Dispatch<SetStateAction<string>>;
    autoAddNewRow?: boolean;
    // Row selection (only when onRowSelectionChange is provided)
    enableRowSelection: boolean;
    rowSelection: RowSelectionState;
    isRowSelected: (rowId: string) => boolean;
    toggleRowSelected: (rowId: string) => void;
    toggleAllCurrentPageSelected: (rows: Row<ICatalogData>[]) => void;
    editedCellIds?: Set<string>;
  } & Pick<
    TableProps,
    | 'columns'
    | 'errors'
    | 'onUpdateItem'
    | 'onBlur'
    | 'onSelect'
    | 'pinFirstColumn'
    | 'name'
    | 'onDelete'
    | 'onEditRow'
    | 'onSetTemplate'
    | 'onArchive'
    | 'onDuplicate'
    | 'onInsert'
    | 'onAddClick'
    | 'onCreateItem'
    | 'filter'
    | 'filters'
    | 'onFilterChange'
    | 'onFetchFilterValues'
    | 'columnFilters'
    | 'emptyText'
    | 'isLoading'
    | 'onAddRule'
    | 'onCopyRule'
    | 'onDeleteRule'
    | 'cellBorders'
  >
>({} as any);
export const useTableContext = () => useContext(tableContext);

export const TableContextProvider: FC<PropsWithChildren & TableProps> = ({
  children,
  columns: columnsRaw,
  mode = 'standard',
  errors,
  onAddClick,
  onDelete,
  onSetTemplate,
  onDuplicate,
  onInsert,
  onUpdateItem,
  onCreateItem,
  onBlur,
  onSelect,
  pinFirstColumn,
  data,
  onSort,
  sort,
  filter,
  filters,
  onFilterChange,
  onFetchFilterValues,
  columnFilters,
  name,
  onEditRow,
  onArchive,
  defaultExpanded,
  id,
  tableScale = 'lg',
  autoAddNewRow,
  fetchMore,
  emptyText,
  isLoading,
  onAddRule,
  onCopyRule,
  onDeleteRule,
  rowSelection: controlledRowSelection,
  onRowSelectionChange,
  enableColumnResize,
  onColumnResize,
  editedCellIds,
  cellBorders,
}) => {
  // Мемоизируем отфильтрованный список: иначе новый массив на каждом рендере
  // заставляет init-эффект ширин (ниже) сбрасывать columnSizing во время ресайза
  // (откат ширины) и перестраивать колонки каждый кадр (лаги).
  const columns = useMemo(
    () => columnsRaw?.filter(({ viewable }) => viewable),
    [columnsRaw],
  );
  const EXPAND_STATE_STORAGE_KEY = `table-expand-${id}`;
  const storageExpanded = localStorage.getItem(EXPAND_STATE_STORAGE_KEY);
  const defaultExpandedState = storageExpanded
    ? JSON.parse(storageExpanded)
    : defaultExpanded || {};
  const [selectedCells, setSelectedCells] = useState<string[]>([]);
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<ExpandedState>(defaultExpandedState);
  const [lastCreatedRowId, setLastCreatedRowId] = useState<string>('');
  const [localRowId, setLocalRowId] = useState<string>('');
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>({});
  const userResizedRef = useRef(false);

  const handleColumnSizingChange: OnChangeFn<ColumnSizingState> = (
    updater,
  ) => {
    userResizedRef.current = true;
    setColumnSizing((prev) =>
      typeof updater === 'function' ? updater(prev) : updater,
    );
  };

  useEffect(() => {
    if (userResizedRef.current) {
      userResizedRef.current = false;
      onColumnResize?.(columnSizing);
    }
  }, [columnSizing, onColumnResize]);

  useEffect(() => {
    if (!enableColumnResize) return;
    const init: ColumnSizingState = {};
    columns?.forEach((c) => {
      if (c.width) init[c.id] = c.width;
    });
    setColumnSizing(init);
  }, [columns, enableColumnResize]);
  const enableRowSelection = Boolean(
    controlledRowSelection && onRowSelectionChange,
  );
  const rowSelection: RowSelectionState = controlledRowSelection || {
    allSelected: false,
    selectedRowIds: [],
    excludedRowIds: [],
  };

  const memoizedColumns = useMemo(() => {
    return generateColumns(columns);
  }, [columns]);

  const updateEditingCell = useCallback(
    (value: string | null, keepLocalRowId = false) => {
      setEditingCell(value);
      !keepLocalRowId && setLocalRowId('');
      !keepLocalRowId && setLastCreatedRowId('');
    },
    [],
  );

  const updateExpanded = useCallback(
    (
      updaterOrValue: ExpandedState | ((old: ExpandedState) => ExpandedState),
    ) => {
      setExpanded((prev) => {
        const next =
          typeof updaterOrValue === 'function'
            ? updaterOrValue(prev || {})
            : updaterOrValue;
        const values = Object.values(next || {});
        if (values.length === 1 && values[0] === true) {
          return prev;
        }
        localStorage.setItem(EXPAND_STATE_STORAGE_KEY, JSON.stringify(next));

        return next;
      });
    },
    [EXPAND_STATE_STORAGE_KEY],
  );

  const table = useReactTable<ICatalogData>({
    columns: memoizedColumns as any,
    data: data,
    state: {
      sorting: sort ? [sort] : [],
      expanded,
      columnSizing,
    },
    enableColumnResizing: enableColumnResize,
    columnResizeMode: 'onChange',
    onColumnSizingChange: handleColumnSizingChange,
    manualSorting: true,
    onSortingChange: (state: any) => {
      onSort && onSort(state(sort ? [sort] : [])[0]);
    },
    onExpandedChange: updateExpanded,
    getSubRows: (row) => row.subRows,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
    getRowId: (row) => `${row.meta.id}`,
    meta: {
      getRowMeta: (rowId) =>
        data.find((_, id) => id === Number(rowId))?.meta as DataMeta,
      addEmptyRow: () => {
        return;
      },
    },
  });

  const allCells = useMemo(
    () => {
      return table
        .getRowModel()
        .flatRows.flatMap((row) => row.getVisibleCells());
    },

    // Warning! Table doesn't trigger update, should call getRowModel to get object-like structure
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [table, memoizedColumns, expanded, table.getRowModel()],
  );

  const rows = useMemo(() => {
    return table.getRowModel().rows;
  }, [table, memoizedColumns, expanded]);

  const isRowSelected = useCallback(
    (rowId: string) => {
      if (!enableRowSelection) return false;
      if (rowSelection.allSelected) {
        return !rowSelection.excludedRowIds.includes(rowId);
      }
      return rowSelection.selectedRowIds.includes(rowId);
    },
    [enableRowSelection, rowSelection],
  );

  const toggleRowSelected = useCallback(
    (rowId: string) => {
      if (!enableRowSelection) return;

      if (rowSelection.allSelected) {
        const isExcluded = rowSelection.excludedRowIds.includes(rowId);
        const nextExcluded = isExcluded
          ? rowSelection.excludedRowIds.filter((id) => id !== rowId)
          : [...rowSelection.excludedRowIds, rowId];

        onRowSelectionChange?.({
          allSelected: true,
          selectedRowIds: [],
          excludedRowIds: nextExcluded,
        });
        return;
      }

      const isSelected = rowSelection.selectedRowIds.includes(rowId);
      const nextSelected = isSelected
        ? rowSelection.selectedRowIds.filter((id) => id !== rowId)
        : [...rowSelection.selectedRowIds, rowId];

      onRowSelectionChange?.({
        allSelected: false,
        selectedRowIds: nextSelected,
        excludedRowIds: [],
      });
    },
    [enableRowSelection, onRowSelectionChange, rowSelection],
  );

  const toggleAllCurrentPageSelected = useCallback(
    (pageRows: Row<ICatalogData>[]) => {
      if (!enableRowSelection) return;

      const pageIds = pageRows.map((r) => r.id);
      const pageAllSelected = pageIds.length
        ? pageIds.every((id) => isRowSelected(id))
        : false;

      if (rowSelection.allSelected) {
        // Если чекбокс в хедере был "checked" - снимем всё.
        // Если был indeterminate - включим "все" заново (уберём exclude).
        onRowSelectionChange?.(
          pageAllSelected
            ? { allSelected: false, selectedRowIds: [], excludedRowIds: [] }
            : { allSelected: true, selectedRowIds: [], excludedRowIds: [] },
        );
        return;
      }

      // Включение "select all": считаем, что выбрана вся выборка.
      onRowSelectionChange?.({
        allSelected: true,
        selectedRowIds: [],
        excludedRowIds: [],
      });
    },
    [enableRowSelection, isRowSelected, onRowSelectionChange, rowSelection],
  );

  const handleAddClick = useCallback(
    (entity: any) => {
      const id = uuidv4();
      entity.meta.id = id;
      entity.meta.sortIndex = (entity.meta.sortIndex || 0) + 1;
      updateEditingCell(`${id}_title`, true);
      setSelectedCells([`${id}_title`]);
      onAddClick?.(entity);
    },
    [onAddClick],
  );

  const handleDuplicate = useCallback(
    (meta: ICatalogMetaData) => {
      onDuplicate?.(meta);
    },
    [onDuplicate],
  );

  const handleInsert = useCallback(
    (meta: ICatalogMetaData) => {
      const id = uuidv4();
      const parentId = meta?.id;
      onAddClick?.({
        data: [],
        meta: { ...meta, parentId, id: id, sortIndex: 0 },
      });
      updateEditingCell(`${id}_title`, true);
      setSelectedCells([`${id}_title`]);
      if (parentId) {
        updateExpanded((prev) => ({
          ...(typeof prev === 'object' ? prev : {}),
          [parentId]: true,
        }));
      }
    },
    [onInsert],
  );

  const value = useMemo(
    () => ({
      columns,
      mode,
      errors,
      selectedCells,
      setSelectedCells,
      editingCell,
      updateEditingCell,
      onUpdateItem,
      onBlur,
      onSelect,
      pinFirstColumn,
      table,
      allCells,
      name,
      onArchive,
      onDelete,
      onEditRow,
      onSetTemplate,
      onAddClick: handleAddClick,
      onDuplicate: handleDuplicate,
      onInsert: handleInsert,
      tableScale,
      lastCreatedRowId,
      setLastCreatedRowId,
      localRowId,
      fetchMore,
      setLocalRowId,
      onCreateItem,
      autoAddNewRow,
      enableRowSelection,
      rowSelection,
      isRowSelected,
      toggleRowSelected,
      toggleAllCurrentPageSelected,
      rows,
      filters,
      filter,
      onFilterChange,
      onFetchFilterValues,
      columnFilters,
      emptyText,
      isLoading,
      onAddRule,
      onCopyRule,
      onDeleteRule,
      editedCellIds,
      cellBorders,
    }),
    [
      columns,
      mode,
      errors,
      selectedCells,
      editingCell,
      updateEditingCell,
      onUpdateItem,
      onBlur,
      onSelect,
      pinFirstColumn,
      table,
      allCells,
      name,
      onArchive,
      filter,
      fetchMore,
      onDelete,
      onEditRow,
      onSetTemplate,
      handleAddClick,
      handleDuplicate,
      tableScale,
      lastCreatedRowId,
      localRowId,
      onCreateItem,
      autoAddNewRow,
      rows,
      rowSelection,
      isRowSelected,
      toggleRowSelected,
      toggleAllCurrentPageSelected,
      filters,
      onFilterChange,
      onFetchFilterValues,
      columnFilters,
      emptyText,
      isLoading,
      onAddRule,
      onCopyRule,
      onDeleteRule,
      editedCellIds,
      cellBorders,
    ],
  );

  return (
    <tableContext.Provider value={value}>{children}</tableContext.Provider>
  );
};
