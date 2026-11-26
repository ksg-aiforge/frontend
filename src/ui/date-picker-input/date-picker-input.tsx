import {
  DatePickerInput as MantineDatePickerInput,
  DatePickerInputProps as MantineDatePickerInputProps,
} from '@mantine/dates';
import { MantineTheme } from '@mantine/core';
import { useState } from 'react';
import classes from './date-picker-input.module.css';
import { LabelVariant } from '../label-variant';
import { isFilterValueFilled } from '../is-filter-value-filled';
import { fieldWrapperVars } from '../input/field-size';

export const DatePickerInputTheme = {
  classNames: {
    root: classes.root,
    body: classes.body,
    radio: classes.radio,
    icon: classes.icon,
    label: classes.label,
    input: classes.input,
    section: classes.section,
    day: classes.day,
    calendarHeaderControl: classes.calendarHeaderControl,
    calendarHeaderLevel: classes.calendarHeaderLevel,
    required: classes.required,
    error: classes.error,
    description: classes.description,
  },
  vars: (theme: MantineTheme, props: DatePickerInputProps) =>
    fieldWrapperVars(props),
};

export type DatePickerInputProps<
  Type extends 'default' | 'range' | 'multiple' = 'default',
> = MantineDatePickerInputProps<Type> & {
  /** Оформление подписи: 'caption' = 11px / 16px / dark-2, 'filter' — фильтр списка. */
  labelVariant?: LabelVariant;
};

export const DatePickerInput = <
  Type extends 'default' | 'range' | 'multiple' = 'default',
>(
  props: DatePickerInputProps<Type>,
) => {
  const { labelVariant, wrapperProps, labelProps, ...rest } = props;
  // Фильтры вида «создано»/«обновлено» (table-filter.tsx и аналоги) держат
  // диапазон дат неуправляемо, через defaultValue — data-filled раньше
  // смотрел только на rest.value и никогда не включался (P2-3 ревью волны 1).
  const isControlled = rest.value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(
    rest.defaultValue ?? null,
  );
  const currentValue = isControlled ? rest.value : uncontrolledValue;
  const isFilled =
    labelVariant === 'filter' && isFilterValueFilled(currentValue);

  return (
    <MantineDatePickerInput<Type>
      {...(rest as MantineDatePickerInputProps<Type>)}
      onChange={(value) => {
        if (!isControlled) setUncontrolledValue(value as never);
        (rest as { onChange?: (value: unknown) => void }).onChange?.(value);
      }}
      wrapperProps={{
        ...wrapperProps,
        ...(isFilled ? { 'data-filled': true } : {}),
      }}
      labelProps={{
        ...labelProps,
        'data-label-variant': labelVariant ?? 'default',
      }}
    />
  );
};
