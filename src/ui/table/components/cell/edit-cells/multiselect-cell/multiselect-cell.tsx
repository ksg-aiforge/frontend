import React, { useMemo } from 'react';
import { Flex, Stack } from '@mantine/core';
import { IconPlus, IconCopy, IconTrash } from '@tabler/icons-react';
import { modals } from '@mantine/modals';
import classes from './multiselect-cell.module.css';
import { MultiSelectCheckbox } from '../../../../../multi-select-checkbox';
import { CategoryAttributeRule } from '../../../../../dto';
import { IconButton } from '../../../../../icon-button';

// Маппинг enum значений на человекочитаемые названия
export const MULTISELECT_OPTIONS = [
  { value: '0', label: 'Все' },
  { value: '1', label: 'ЗРК' },
  { value: '2', label: 'ОМС' },
  { value: '3', label: 'ГФЗ' },
  { value: '4', label: 'ПМЗ' },
  { value: '5', label: 'ТОП МП' },
  { value: '6', label: 'ИПЗ' },
  { value: '7', label: 'ГФЗ Артикул' },
  { value: '8', label: 'ОМС ГФЗ Похожие' },
  { value: '9', label: 'ОМС ГФЗ Похожие СТМ' },
  { value: '10', label: 'ОМС ГФЗ Точные с брендом' },
  { value: '11', label: 'ОМС ГФЗ Точные без бренда' },
];

export interface MultiselectCellMeta {
  isFirstInGroup: boolean;
  rule: CategoryAttributeRule;
  deletable: boolean;
}

export interface MultiselectCellProps {
  value: string[];
  meta?: MultiselectCellMeta;
  options?: { value: string; label: string }[];
  onChange?: any;
  onAddRule?: any;
  onCopyRule?: any;
  onDeleteRule?: any;
  id: string;
}

const ICON_PROPS = {
  size: 16,
  stroke: 1.5,
};

export const MultiselectCell = React.forwardRef<
  HTMLInputElement,
  MultiselectCellProps
>(
  (
    { value, meta, options, onChange, onAddRule, onCopyRule, onDeleteRule, id },
    ref,
  ) => {
    const rule = meta?.rule;
    const handleSelectChange = (values: string[], newValue?: string) => {
      if (newValue === '' || !values.length) {
        onChange?.(['']);
        return;
      } else {
        const newValuesMapping = values.filter((v) => v !== '');
        onChange?.(newValuesMapping);
      }
    };

    const handleAdd = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (meta?.rule) {
        onAddRule?.({
          categoryId: rule?.categoryId,
          paramId: rule?.paramId,
          categoryTreeTitle: rule?.categoryTreeTitle,
          categoryTitle: rule?.categoryTitle,
          categoryExternalId: rule?.categoryExternalId,
          paramTitle: rule?.paramTitle,
          paramExternalId: rule?.paramExternalId,
        } as any);
      }
    };

    const handleCopy = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (meta?.rule && value !== undefined) {
        onCopyRule?.(meta.rule, value);
      }
    };

    const handleDelete = (e: React.MouseEvent) => {
      e.stopPropagation();

      modals.openContextModal({
        modal: 'confirmationModal',
        title: 'Удаление',
        innerProps: {
          message: 'Вы уверены, что хотите удалить это правило?',
          confirmLabel: 'Удалить',
          cancelLabel: 'Отменить',
          confirmKind: 'primary',
          onConfirm: () => {
            if (meta?.rule && value !== undefined) {
              onDeleteRule?.(meta.rule, value);
            }
          },
        },
      });
    };

    const valueMapping = useMemo(
      () => value?.map((v) => v.toString()),
      [value],
    );

    return (
      <Stack ref={ref as any} className={classes.root} gap={4}>
        <MultiSelectCheckbox
          data={options || MULTISELECT_OPTIONS}
          value={valueMapping}
          onOptionSubmit={handleSelectChange}
          size="xs"
          width="100%"
          placeholder="Выберите тип"
          clearable={valueMapping.length === 1 ? valueMapping[0] !== '' : true}
        />
        <Flex className={classes.actionsContainer} gap={4}>
          {
            <IconButton size="sm" kind="grey" onClick={handleAdd}>
              <IconPlus {...ICON_PROPS} />
            </IconButton>
          }
          <IconButton size="sm" kind="grey" onClick={handleCopy}>
            <IconCopy {...ICON_PROPS} />
          </IconButton>
          {meta?.deletable && (
            <IconButton size="sm" kind="danger" onClick={handleDelete}>
              <IconTrash {...ICON_PROPS} />
            </IconButton>
          )}
        </Flex>
      </Stack>
    );
  },
);
