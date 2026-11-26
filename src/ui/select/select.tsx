import {
  Flex,
  Select as MantineSelect,
  SelectProps as MantineSelectProps,
  MantineTheme,
} from '@mantine/core';

import classes from './select.module.css';
import { IconAlertCircle, IconChevronDown } from '@tabler/icons-react';
import { forwardRef, useState } from 'react';
import cx from 'clsx';
import { Hint } from '../hint';
import { LabelVariant } from '../label-variant';
import { isFilterValueFilled } from '../is-filter-value-filled';
import { fieldWrapperVars } from '../input/field-size';

export const SelectTheme = {
  classNames: {
    root: classes.root,
    input: classes.input,
    dropdown: classes.dropdown,
    option: classes.option,
    section: classes.section,
    label: classes.label,
    description: classes.description,
    error: classes.error,
    required: classes.required,
    wrapper: classes.wrapper,
    options: classes.options,
  },
  vars: (theme: MantineTheme, props: SelectProps) => fieldWrapperVars(props),
};

// 'xl' сюда не добавляем: план разрешил рост только для InputSize (Plan
// corrections), и у Select его никто не запрашивает (P3-6 ревью волны 1).
export type SelectSize = 'lg' | 'md' | 'sm' | 'xs';

export interface SelectProps extends MantineSelectProps {
  size?: SelectSize;
  hint?: string;
  withErrorText?: boolean;
  /** Оформление подписи: 'caption' = 11px / 16px / dark-2, 'filter' — фильтр списка. */
  labelVariant?: LabelVariant;
}

// forwardRef: ref уходит на <input> Mantine — нужен потребителям, которым
// требуется императивный доступ к полю (например, снять фокус после выбора).
export const Select = forwardRef<HTMLInputElement, SelectProps>(function Select(
  {
    size = 'md',
    inputWrapperOrder = ['label', 'input', 'description', 'error'],
    hint,
    label,
    description,
    error,
    onDropdownOpen,
    onDropdownClose,
    allowDeselect = false,
    withErrorText = true,
    labelVariant,
    value,
    classNames,
    wrapperProps,
    ...rest
  },
  ref,
) {
  const [isOpen, setOpen] = useState(false);
  const isFilled = labelVariant === 'filter' && isFilterValueFilled(value);
  // `classNames` у Mantine может быть функцией-резолвером — секции/инпут
  // берём только из статического объекта (единственная форма, которую
  // передают потребители сейчас, напр. select-cell.tsx).
  const staticClassNames =
    typeof classNames === 'function' ? undefined : classNames;

  return (
    <MantineSelect
      ref={ref}
      size={size}
      mb={0}
      rightSection={
        <IconChevronDown
          stroke={1.8}
          width={12}
          height={12}
          pointerEvents="none"
        />
      }
      onDropdownOpen={() => {
        onDropdownOpen && onDropdownOpen();
        setOpen(true);
      }}
      onDropdownClose={() => {
        onDropdownClose && onDropdownClose();
        setOpen(false);
      }}
      wrapperProps={{
        ...wrapperProps,
        ...(isFilled ? { 'data-filled': true } : {}),
      }}
      styles={{
        ...rest?.styles,
        wrapper: {
          ...(withErrorText ? {} : { marginBottom: 0 }),
        },
      }}
      classNames={{
        ...staticClassNames,
        section: cx(staticClassNames?.section, isOpen && classes.iconRotate),
        input: cx(staticClassNames?.input, isOpen && classes.inputActive),
      }}
      inputWrapperOrder={inputWrapperOrder}
      description={!error ? description : null}
      error={
        error
          ? typeof error === 'boolean'
            ? error
            : (
                <>
                  <IconAlertCircle size={14} />
                  {error}
                </>
              )
          : null
      }
      allowDeselect={allowDeselect}
      value={value}
      {...rest}
      labelProps={{ 'data-label-variant': labelVariant ?? 'default' }}
      label={
        hint ? (
          <Flex gap={8}>
            <span>{label}</span>
            <Hint label={hint} color="var(--mantine-color-grey-5)" />
          </Flex>
        ) : (
          label && <span>{label}</span>
        )
      }
      checkIconPosition={'right'}
      errorProps={withErrorText ? {} : { display: 'none' }}
    />
  );
});
