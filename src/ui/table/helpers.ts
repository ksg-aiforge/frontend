import { Cell, createColumnHelper } from '@tanstack/react-table';

export type cellDirection = 'prev' | 'next' | 'up' | 'down';

const columnHelper = createColumnHelper<any>();

const DEFAULT_COLUMN_SIZE = 1000;
const DEFAULT_ACTIONS_SIZE = 104;

import { ColumnDataType, ICatalogData, IColumn } from '../dto';
import { formatDateFromSeconds } from '../utils/formatDate';
import { TableScale } from './table.types';

export const getCellIndex = (
  id: string,
  direction: cellDirection,
  allCells: Cell<any, unknown>[],
  step?: number,
) => {
  const cellIndex = allCells.findIndex((cell) => cell.id === id);

  if (direction === 'prev') {
    if (cellIndex === 0) return 0;
    return cellIndex - 1;
  }

  if (direction === 'next') {
    if (cellIndex + 1 === allCells.length) return cellIndex;
    return cellIndex + 1;
  }

  if (direction === 'up' && step) {
    if (cellIndex - step < 0) return cellIndex;
    return cellIndex - step;
  }

  if (direction === 'down' && step) {
    if (cellIndex + step > allCells.length) return cellIndex;
    return cellIndex + step;
  }

  return 0;
};

export const generateColumns = (columns: IColumn[]) =>
  columns.map((column) => {
    switch (column.data_type) {
      case ColumnDataType.STRING:
      case ColumnDataType.DEADLINE:
      case ColumnDataType.PRIORITY:
      case ColumnDataType.CLIENT:
        // Значение сырое (дата «YYYY-MM-DD» / код приоритета), вид даёт cell.tsx.
        return accessString(column);
      case ColumnDataType.ENUM:
        return accessEnum(column);
      case ColumnDataType.TIMESTAMP:
        return accessTimestamp(column);
      case ColumnDataType.BOOL:
        return accessBool(column);
      case ColumnDataType.RANGE:
        return accessRange(column);
      case ColumnDataType.COMPLIANCE:
        return accessCompliance(column);
      case ColumnDataType.MULTISELECT:
        return accessMultiselect(column);
      case ColumnDataType.BADGE:
        return accessBadge(column);
      case ColumnDataType.STATUS:
        return accessStatus(column);
      default:
        return accessArchive(column);
    }
  });

const accessArchive = (column: IColumn) =>
  columnHelper.accessor('archive', {
    ...column,
    header: '',
    cell: '',
    size: column.width || DEFAULT_ACTIONS_SIZE,
    enableSorting: false,
  });

const accessString = (column: IColumn) => {
  return columnHelper.accessor(
    (row: ICatalogData) => {
      return row.value.find(({ meta }) => meta?.columnId === column.id)?.value;
    },
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );
};

const accessEnum = (column: IColumn) => {
  return columnHelper.accessor(
    (row: ICatalogData) => {
      return row.value.find(({ meta }) => meta?.columnId === column.id)?.meta
        ?.label;
    },
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );
};

const accessTimestamp = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      formatDateFromSeconds(
        row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
      ),
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

const accessBool = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      !!row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

const accessRange = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

const accessCompliance = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

const accessMultiselect = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

const accessBadge = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

// Статус спецификации: презентация целиком в StatusCell (cell.tsx читает
// meta.specification), здесь — заголовок, ширина и сортировка. Без этого кейса
// колонка проваливалась в accessArchive и теряла заголовок «Статус».
const accessStatus = (column: IColumn) =>
  columnHelper.accessor(
    (row: ICatalogData) =>
      row.value.find(({ meta }) => meta?.columnId === column.id)?.value,
    {
      ...column,
      header: column.label,
      cell: (info) => info.getValue(),
      enableSorting: column.is_sortable,
      maxSize: DEFAULT_COLUMN_SIZE,
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      minSize: column.minWidth || 150,
      size: column.width || 150,
    },
  );

// Вид ячейки в списковых таблицах (спека 2026-09-16 §8.5). Порядок признаков
// фиксирован: тип данных БФФ первичен, затем цвет/ссылка, затем короткий
// список идентификаторов колонок под моно-начертание, иначе обычный текст.
export type CellVariant =
  | 'number'
  | 'mono'
  | 'secondary'
  | 'date'
  | 'deadline'
  | 'priority'
  | 'client'
  | 'text';

const MONO_COLUMN_IDS = new Set([
  'partnerId',
  'partnerCode',
  'partner_code',
  'externalId',
]);

export const resolveCellVariant = (
  column: Pick<IColumn, 'id' | 'data_type' | 'color'>,
  {
    rowHasHref,
    isFirstDataColumn,
  }: { rowHasHref?: boolean; isFirstDataColumn?: boolean } = {},
): CellVariant => {
  if (column.data_type === ColumnDataType.TIMESTAMP) return 'date';
  if (column.data_type === ColumnDataType.DEADLINE) return 'deadline';
  if (column.data_type === ColumnDataType.PRIORITY) return 'priority';
  if (column.data_type === ColumnDataType.CLIENT) return 'client';
  // Список идентификаторов — раньше проверки цвета БФФ (S7, визуальная
  // вычистка задачи 17): мок помечает номер клиента `dark-2`, как обычный
  // вторичный текст, но по колонке это код — моно-начертание важнее.
  if (MONO_COLUMN_IDS.has(column.id)) return 'mono';
  if (column.color === 'blue-3' || (rowHasHref && isFirstDataColumn)) {
    return 'number';
  }
  if (column.color === 'dark-2') return 'secondary';
  return 'text';
};

// Признак «колонка фиксированной ширины» в списковых таблицах (спека §8.5, C2,
// S7 задачи 17) — раньше был скопирован дословно в table.tsx (расчёт minTableWidth)
// и header.tsx (стиль th), из одного места критерий разошёлся бы незаметно
// (архитектор, ревью 16.09, P2-2).
export const isFixedWidthColumn = (
  column: Pick<IColumn, 'id' | 'data_type' | 'fixedWidth'>,
  variant: CellVariant,
): boolean =>
  column.id === 'actions' ||
  !!column.fixedWidth ||
  variant === 'number' ||
  variant === 'date' ||
  variant === 'mono' ||
  column.data_type === ColumnDataType.BADGE ||
  column.data_type === ColumnDataType.STATUS;

export const getTableCellContentWidth = (
  contentLength: number,
  tableScale: TableScale,
) => {
  if (tableScale === 'lg') {
    return contentLength * 10 + 16 * 2;
  }
  if (tableScale === 'md') {
    return contentLength * 9 + 10 * 2;
  }
  return contentLength * 8.3 + 10 * 2;
};

export const COLUMN_SCALE_MAP = {
  lg: 1,
  md: 1,
  sm: 0.7,
};

export const CELL_TEXT_SIZE_MAP = {
  lg: 'm',
  md: 'm',
  sm: 'xs',
};

export const CELL_SELECT_SIZE_MAP = {
  lg: 'md',
  md: 'sm2',
  sm: 'xs',
};

export const CELL_TEXTAREA_SIZE_MAP = {
  lg: 'md',
  md: 'sm',
  sm: 'xs',
};

export const CELL_INPUT_SIZE_MAP = {
  lg: 'md',
  md: 'sm',
  sm: 'xs',
};

export const CELL_ICON_HEIGHT_MAP = {
  lg: '20px',
  md: '18px',
  sm: '16px',
};
