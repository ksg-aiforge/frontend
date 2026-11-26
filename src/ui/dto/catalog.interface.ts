import { Timestamp } from './proto-stubs';
import {
  CategoryAttributeRuleRange,
  CategoryAttributeRuleCompliance,
  OfferSearchSynonym,
  Specification,
} from './proto-stubs';
import { IColumn, IOption } from './column.interface';
import * as tablerIcons from '@tabler/icons-react';

export interface SelectionsMeta {
  name: CatalogName.SELECTIONS;
}

export interface RulesMeta {
  name: CatalogName.RULES;
}

export interface CategoryRulesMeta {
  name: CatalogName.CATEGORY_RULES;
}

export interface UsersMeta {
  name: CatalogName.USERS;
}

export interface SpecificationsMeta {
  name: CatalogName.SPECIFICATIONS;
}

export interface SpecificationTemplatesMeta {
  name: CatalogName.SPECIFICATION_TEMPLATES;
}

export interface OfferSearchSynonymsMeta {
  name: CatalogName.OFFER_SEARCH_SYNONYMS;
}

export type EntityMeta =
  | SelectionsMeta
  | RulesMeta
  | CategoryRulesMeta
  | UsersMeta
  | SpecificationsMeta
  | SpecificationTemplatesMeta
  | OfferSearchSynonymsMeta;

export interface ICatalogEntity {
  value: ICatalogValue;
  meta?: ICatalogMetaData;
}

export type ICatalogData = {
  value: ICatalogEntity[];
  meta: ICatalogMetaData;
  subRows?: ICatalogData[];
};

export type ICatalogMetaData = EntityMeta & DataMeta;

export interface RequestTypeValue {
  requestType: number;
  isFirstInGroup: boolean;
  rowData: {
    categoryExternalId: string;
    paramExternalId: string;
    category: string;
    paramTitle: string;
  };
}

export type ICatalogValue =
  | string
  | number
  | boolean
  | Timestamp
  | CategoryAttributeRuleRange
  | CategoryAttributeRuleCompliance[]
  | RequestTypeValue
  | number[]
  | string[];

export type DataMeta = {
  columnId?: string;
  rowId?: string;
  id?: string;
  archive?: boolean;
  href?: string;
  label?: string;
  description?: string;
  isTemplate?: boolean;
  type?: string;
  sortIndex?: number;
  color?: string;
  categoryExternalId?: string;
  paramExternalId?: string;
  userGroupId?: string;
  parentId?: string;
  userGroup?: any;
  contextMenu?: ContextMenuItem[];
  /** Полный объект спецификации для edit-формы (см. convertDataToCatalog). */
  specification?: Specification;
  offerSearchSynonym?: OfferSearchSynonym;
  /**
   * Перенос текста в теле ячейки: white-space: break-spaces (сохраняет \n и
   * переносит длинные значения) вместо nowrap+ellipsis. Читается cell.tsx.
   */
  wrap?: boolean;
  /** Ограничение высоты ячейки со скроллом (px). Читается cell.tsx. */
  maxHeight?: number;
  /** Сырой SVG-разметкой; рендерится cell.tsx слева от значения. */
  icon?: string;
  /** Тултип по наведению на icon (используется для признака кастомной формы). */
  iconTooltip?: string;
};

export interface ICatalogMain {
  columns: IColumn[];
  data: ICatalogData[];
  nextPageToken?: string;
  totalCount?: number;
}

export enum CatalogName {
  SELECTIONS = 'selections',
  RULES = 'rules',
  CATEGORY_RULES = 'category-rules',
  USERS = 'users',
  SELECTION_REQUEST_TYPES = 'selection-request-types',
  CATEGORY_ATTRIBUTE_PRESETS = 'category-attribute-presets',
  SPECIFICATIONS = 'specifications',
  SPECIFICATION_TEMPLATES = 'specification-templates',
  OFFER_SEARCH_SYNONYMS = 'offer-search-synonyms',
}

export type ICatalogFilter = Record<string, string[]> | null;

export type ICatalogFilters = {
  label: string;
  id: string;
  options: IOption[];
}[];

export type ICatalogSort = {
  id: string;
  desc: boolean;
} | null;

export type CatalogAction =
  | 'delete'
  | 'addTemplate'
  | 'removeTemplate'
  | 'edit'
  | 'duplicate'
  | 'archive';

export type ContextMenuAction =
  | 'delete'
  | 'deleteSome'
  | 'duplicate'
  | 'create'
  | 'insert'
  | 'groupIntoGroup'
  | 'groupIntoStage'; //...etc

export type ContextMenuItem = {
  action: ContextMenuAction;
  icon: keyof typeof tablerIcons;
  title: string;
  group?: 'general';
  bulk?: boolean; // allowed to operate with multiple items
};
