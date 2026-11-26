export enum ColumnDataType {
  STRING = 'string',
  BOOL = 'bool',
  LINK = 'link',
  ENUM = 'enum',
  FLOAT = 'float',
  TIMESTAMP = 'timestamp',
  REORDER = 'reorder',
  MEDIA = 'media',
  RANGE = 'range',
  COMPLIANCE = 'compliance',
  MULTISELECT = 'multiselect',
  BADGE = 'badge',
  STATUS = 'status',
  /** Срок: значение «YYYY-MM-DD», в ячейке — дата и «N дн.» до неё. */
  DEADLINE = 'deadline',
  /** Приоритет: значение — код из SELECTION_PRIORITIES. */
  PRIORITY = 'priority',
  /** Клиент: значение — название, под ним в ячейке номер клиента (partnerId той же строки). */
  CLIENT = 'client',
}

export enum ColumnInputType {
  DROPZONE = 'dropzone',
  INPUT = 'input',
  SELECT = 'select',
  AUTOCOMPLETE = 'autocomplete',
  TEXTAREA = 'textarea',
  CHECKBOX = 'checkbox',
  RANGE = 'range',
  COMPLIANCE = 'compliance',
  MULTISELECT = 'multiselect',
}

export enum ColumnFilterType {
  INPUT = 'input',
  CHECKBOX = 'checkbox',
  AUTOCOMPLETE = 'autocomplete',
  RANGE = 'range',
  MULTISELECT = 'multiselect',
}

export interface IOption {
  label: string;
  value: string;
}

export interface IColumn {
  id: string;
  label: string;
  description?: string;
  data_type?: ColumnDataType;
  is_sortable?: boolean;
  color?: string;
  placeholder?: string;
  hint?: string;
  viewable: boolean;
  editable?: boolean;
  filterable?: boolean;
  filter_type?: ColumnFilterType;
  match?: string;
  options?: IOption[];
  max?: number;
  wrap?: boolean;
  minWidth?: number;
  width?: number;
  /** Держать `width` и в списковой таблице, где текстовые колонки иначе
   *  делят остаток поровну (список заявок: «Специалист», 21.09). */
  fixedWidth?: boolean;
  alignRight?: boolean;
  postfix?: string;
  prefix?: string;
  blocked?: boolean;
  input_type?: ColumnInputType;
  fractionDigits?: number;
  hidden?: boolean;
}

/**
 * Приоритет подбора (список заявок). Коды едины для BFF (значение ячейки и
 * фильтр) и UI (подпись, цвет, опции фильтра). «Оценка» — подбор, который ещё
 * не обработан до конца и приоритета не получил.
 */
export const SELECTION_PRIORITIES = [
  { value: 'estimate', label: 'Оценка' },
  { value: 'high', label: 'Высокий' },
  { value: 'medium', label: 'Средний' },
  { value: 'low', label: 'Низкий' },
] as const;
