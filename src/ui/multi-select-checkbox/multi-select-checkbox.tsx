import {
  Combobox,
  Group,
  useCombobox,
  ComboboxProps as MantineComboboxProps,
  Flex,
} from '@mantine/core';

import classes from './multi-select-checkbox.module.css';
import { Checkbox } from '../checkbox';
import { IconChevronUp, IconChevronDown, IconX } from '@tabler/icons-react';
import { Button } from '../button';

import React, { useMemo, useState } from 'react';
import { TextLink } from '../text-link';
import { LabelVariant } from '../label-variant';
import { isFilterValueFilled } from '../is-filter-value-filled';
import { fieldSizeVars } from '../input/field-size';
import cx from 'clsx';

export const MultiSelectCheckboxTheme = {
  classNames: {
    input: classes.input,
    dropdown: classes.dropdown,
    option: classes.option,
    section: classes.section,
  },
};

/** Dealmate: IOption from @dealmate/dto. */
export interface IOption {
  label: string;
  value: string;
}

export interface MultiSelectCheckboxRenderSelectedValueParams {
  value: string[];
  data: IOption[];
  firstSelectedLabel?: string;
  additionalSelectedCount: number;
  placeholder?: string;
}

export interface MultiSelectCheckboxProps
  extends Omit<MantineComboboxProps, 'onOptionSubmit' | 'styles'> {
  placeholder?: string;
  data: IOption[];
  onOptionSubmit: (value: string[], currentValue?: string) => void;
  value: string[];
  maxWidth?: number;
  icon?: React.ReactNode;
  withIconActive?: boolean;
  label?: React.ReactNode;
  /** Оформление подписи: 'caption' = 11px / 16px / dark-2. */
  labelVariant?: LabelVariant;
  clearable?: boolean;
  /** Стили для элементов (например, dropdown: { maxWidth } для дропдауна) */
  styles?: { dropdown?: React.CSSProperties };
  width?: number | string;
  withTopActionButtons?: boolean;
  /** AI-Forge addition (not in Dealmate): a search field on top of the dropdown narrows the options as you type. */
  searchable?: boolean;
  searchPlaceholder?: string;
  nothingFoundMessage?: string;
  defaultValues?: string[];
  renderSelectedValue?: (
    params: MultiSelectCheckboxRenderSelectedValueParams,
  ) => React.ReactNode;
}

export const MultiSelectCheckbox = ({
  placeholder,
  data = [],
  onOptionSubmit,
  value,
  maxWidth,
  icon,
  withIconActive,
  label,
  labelVariant,
  clearable = true,
  withTopActionButtons = false,
  searchable = false,
  searchPlaceholder,
  nothingFoundMessage,
  defaultValues = [],
  renderSelectedValue,
  styles: stylesProp,
  ...rest
}: MultiSelectCheckboxProps) => {
  const [search, setSearch] = useState('');
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      setSearch('');
    },
    onDropdownOpen: () => {
      if (searchable) combobox.focusSearchInput();
      else combobox.updateSelectedOptionIndex('active');
    },
  });

  const handleValueSelect = (val: string) => {
    const updatedValue = value.includes(val)
      ? value.filter((v) => v !== val)
      : [...value, val];
    onOptionSubmit(updatedValue, val);
  };

  const needle = searchable ? search.trim().toLowerCase() : '';
  const visible = needle ? data.filter((option) => option.label.toLowerCase().includes(needle)) : data;

  const options = combobox.dropdownOpened
    ? visible.map((option) => (
        <Combobox.Option
          value={option.value}
          key={option.value}
          active={value.includes(option.value)}
        >
          <Group gap="sm" justify="space-between" wrap="nowrap">
            <span className={classes.optionLabel}>{option.label}</span>
            <Checkbox
              onChange={() => null}
              checked={value.includes(option.value)}
              tabIndex={-1}
              style={{ pointerEvents: 'none' }}
            />
          </Group>
        </Combobox.Option>
      ))
    : [];
  const firstSelectedLabel = data.find((option) => value.includes(option.value))
    ?.label;
  const allValues = data.map((option) => option.value);
  const additionalSelectedCount = Math.max(value.length - 1, 0);

  const activeIcon = useMemo(
    () => withIconActive && !!value.length && value.length !== data.length,
    [data.length, value.length, withIconActive],
  );

  // «Все» — плейсхолдер фильтра по умолчанию, когда потребитель свой не передал (спека §2.2).
  const effectivePlaceholder =
    placeholder ?? (labelVariant === 'filter' ? 'Все' : undefined);
  const isFilled = labelVariant === 'filter' && isFilterValueFilled(value);
  const triggerSize = fieldSizeVars(rest.size === 'xs' ? 'xs' : 'sm');

  const defaultSelectedValue = (
    <span
      className={classes.triggerValue}
      style={!value?.length ? { color: 'var(--dealmate-color-placeholder)' } : undefined}
    >
      {value?.length ? firstSelectedLabel : effectivePlaceholder}
      {!!additionalSelectedCount && `, +${additionalSelectedCount}`}
    </span>
  );

  return (
    <Combobox
      store={combobox}
      // В портале: родитель фильтров (overflow:hidden у сворачиваемой панели) не обрезает список.
      // Всегда вниз, как у Select; высота ограничена окном — список прокручивается, а не уходит за экран.
      withinPortal
      position="bottom-start"
      middlewares={{ flip: false, shift: true }}
      width={'100%'}
      {...rest}
      onOptionSubmit={handleValueSelect}
    >
      <Combobox.DropdownTarget>
        <div
          className={classes.root}
          {...(isFilled ? { 'data-filled': true } : {})}
        >
          <span
            className={classes.label}
            data-label-variant={labelVariant ?? 'default'}
          >
            {label}
          </span>
          {icon ? (
            <Button
              disabled={rest.disabled}
              kind="secondary"
              onlyIcon
              onClick={() => combobox.toggleDropdown()}
              className={classes.iconButton}
            >
              <Flex>
                {activeIcon && (
                  <div className={cx(classes.iconActive, 'icon-active')} />
                )}
                {icon}
              </Flex>
            </Button>
          ) : (
            <button
              type="button"
              disabled={rest.disabled}
              style={{
                width: rest.width || '100%',
                '--input-height': `${triggerSize.height}px`,
                '--dealmate-field-font-size': `${triggerSize.fontSize}px`,
                '--input-radius': `${triggerSize.radius}px`,
                // .trigger composes `input` из field.module.css — новое правило
                // `.input:not([data-with-right-section])` (P2-2 ревью волны 1)
                // задаёт padding-inline-end через эту переменную с более высокой
                // специфичностью, чем .trigger { padding: 0 11px }; без неё
                // отступ съезжал бы на дефолтные 12px вместо 11 (P2-2 не должен
                // цеплять этот триггер побочным эффектом).
                '--dealmate-field-padding-x': `${triggerSize.paddingX}px`,
              } as React.CSSProperties}
              className={classes.trigger}
              onClick={() => combobox.toggleDropdown()}
            >
              {renderSelectedValue
                ? renderSelectedValue({
                    value,
                    data,
                    firstSelectedLabel,
                    additionalSelectedCount,
                    placeholder,
                  })
                : defaultSelectedValue}
              {value?.length && clearable ? (
                <IconX
                  className={classes.triggerIcon}
                  stroke={1.8}
                  size={12}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOptionSubmit([]);
                  }}
                />
              ) : combobox.dropdownOpened ? (
                <IconChevronUp
                  className={classes.triggerIcon}
                  stroke={1.8}
                  size={12}
                />
              ) : (
                <IconChevronDown
                  className={classes.triggerIcon}
                  stroke={1.8}
                  size={12}
                />
              )}
            </button>
          )}
        </div>
      </Combobox.DropdownTarget>

      <Combobox.Dropdown
        style={{
          maxWidth,
          width: 'max-content',
          minWidth: rest.width || (searchable ? 240 : 'unset'),
          maxHeight: 'min(400px, calc(100vh - 220px))',
          overflow: 'auto',
          ...stylesProp?.dropdown,
        }}
      >
        {withTopActionButtons && (
          <Group gap={12} px={12} py={8} justify="flex-end">
            <TextLink
              size="s"
              onClick={() => onOptionSubmit(defaultValues)}
              disabled={rest.disabled}
            >
              По умолчанию
            </TextLink>
            <TextLink
              size="s"
              onClick={() => onOptionSubmit(allValues)}
              disabled={rest.disabled}
            >
              Выбрать все
            </TextLink>
            <TextLink
              size="s"
              onClick={() => onOptionSubmit([])}
              disabled={rest.disabled}
            >
              Сбросить
            </TextLink>
          </Group>
        )}
        {searchable && (
          <Combobox.Search
            className={classes.search}
            value={search}
            onChange={(e) => {
              setSearch(e.currentTarget.value);
              combobox.selectFirstOption();
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        )}
        <Combobox.Options>
          {options}
          {searchable && visible.length === 0 && nothingFoundMessage && (
            <Combobox.Empty>{nothingFoundMessage}</Combobox.Empty>
          )}
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
};
