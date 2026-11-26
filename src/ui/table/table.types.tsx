import { Cell, RowData } from '@tanstack/react-table';

import {
  IColumn,
  IOption,
  DataMeta,
  ICatalogData,
  ICatalogValue,
  ICatalogMetaData,
  ICatalogEntity,
} from '../dto';

declare module '@tanstack/react-table' {
  interface TableMeta<TData extends RowData> {
    addEmptyRow: () => void;
    getRowMeta: (id: number | string) => DataMeta;
  }
}

export type TableModes = 'list' | 'standard' | 'tableField';
export type TableScale = 'lg' | 'md' | 'sm';

export interface RequestTypeRuleData {
  categoryExternalId: string;
  paramExternalId: string;
  categoryTreeTitle: string;
  paramTitle: string;
  mappingRule?: string;
  hideFromFilter?: boolean;
  hideFromMapping?: boolean;
  baseRule?: string;
  rangeRule?: {
    min: string;
    max: string;
    exception: string;
  };
  compliance?: { compliance: string[] }[];
  requestType?: string[];
}

export interface TableProps {
  id?: string;
  columns: IColumn[];
  mode?: TableModes;
  onAddClick?: (data: any) => void;
  data: ICatalogData[];
  onEditRow?: (meta: ICatalogMetaData) => void;
  // Row hover/focus (used to prefetch data of the page the row opens).
  onRowHover?: (meta: ICatalogMetaData) => void;
  onUpdateItem?: (
    updatedValue: ICatalogEntity,
    cell?: Cell<any, unknown>,
  ) => void;
  onCreateItem?: (
    updatedValue: ICatalogEntity,
    cell: Cell<any, unknown>,
  ) => Promise<void>;
  onDelete?: (meta: ICatalogMetaData) => void;
  onSetTemplate?: (meta: ICatalogMetaData) => void;
  onDuplicate?: (meta: ICatalogMetaData) => void;
  onInsert?: (meta: ICatalogMetaData) => void;
  reorderRow?: (
    draggedRowId: string,
    targetRowId: string,
    position: 'before' | 'after' | 'inside',
  ) => void;
  // 'tree' (default) — с зоной «вложить» в середине строки; 'flat' — для
  // таблиц без вложенности: середина делится пополам на before/after.
  dndMode?: 'tree' | 'flat';
  onArchive?: (id: string) => void;
  errors?: { [key: string]: string };
  onSelect?: (id: string) => void;
  onLeave?: (cell?: Cell<any, unknown>) => void;
  onBlur?: (cell?: Cell<any, unknown>) => void;
  onSort?: (sort: ICatalogSort) => void;
  name?: string;
  sort?: ICatalogSort | null;
  defaultExpanded?: boolean;
  entitiesToAppend?: ICatalogData[];
  autoHeight?: boolean;
  pinFirstColumn?: boolean;
  firstColumnWidth?: number;
  tableScale?: TableScale;
  autoAddNewRow?: boolean;
  fetchMore?: () => void;
  filter?: ICatalogFilter;
  filters?: ICatalogFilters;
  onFilterChange?: (columnId: string, values: string[]) => void;
  onFetchFilterValues?: (columnId: string, searchQuery: string) => void;
  columnFilters?: Record<string, string[] | boolean[]>;
  emptyText: string;
  isLoading?: boolean;
  // RequestType cell callbacks
  onAddRule?: (rule: RequestTypeRuleData) => void;
  onCopyRule?: (rule: RequestTypeRuleData, requestType: string) => void;
  onDeleteRule?: (rule: RequestTypeRuleData, requestType: string) => void;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (state: RowSelectionState) => void;
  // Spec-таблица: opt-in возможности (по умолчанию выключены)
  enableColumnResize?: boolean;
  onColumnResize?: (widths: Record<string, number>) => void;
  fillHeight?: boolean;
  // 'compact' — плотные строки (46px вместо 56); по умолчанию выключено.
  density?: 'compact';
  editedCellIds?: Set<string>;
  cellBorders?: boolean;
  totalsRow?: {
    label: string;
    values: Record<string, string>; // columnId -> отформатированное значение
    labelColspan?: number;
  } | null;
}

export type RowSelectionState = {
  allSelected: boolean;
  // When allSelected=false, these rows are selected explicitly.
  selectedRowIds: string[];
  // When allSelected=true, all rows are considered selected except these.
  excludedRowIds: string[];
};

import type * as tablerIcons from '@tabler/icons-react';

export type ContextMenuItem = {
  action: ContextMenuAction;
  icon: keyof typeof tablerIcons;
  title: string;
  group?: 'general';
};

export type ContextMenuAction = 'delete' | 'duplicate'; //...etc

export type ICatalogFilter = Record<string, string[]> | null;
export type ICatalogSort = {
  id: string;
  desc: boolean;
};

export type ICatalogFilters = {
  label: string;
  id: string;
  options: IOption[];
}[];

export type ICatalogDataValues = { [key: string]: ICatalogValue };

export enum CatalogName {
  SELECTIONS = 'selections',
  SPECIFICATIONS = 'specifications',
  SPECIFICATION_TEMPLATES = 'specification-templates',
}
