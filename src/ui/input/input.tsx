import React, { forwardRef, useState } from 'react';
import {
  Flex,
  TextInput as MantineInput,
  TextInputProps as MantineInputProps,
  MantineTheme,
} from '@mantine/core';

import classes from './input.module.css';
import { Hint, HintSize } from '../hint';
import { IconAlertCircle, IconX } from '@tabler/icons-react';
import { LabelVariant } from '../label-variant';
import { isFilterValueFilled } from '../is-filter-value-filled';
import { fieldWrapperVars } from './field-size';

export type InputProps = Omit<MantineInputProps, 'onChange'> &
  React.RefAttributes<HTMLInputElement> & {
    hint?: string;
    match?: string;
    size?: InputSize;
    clearable?: boolean;
    onChange?: (value: string) => void;
    withErrorText?: boolean;
    onClear?: () => void;
    /** Оформление подписи: 'caption' = 11px / 16px / dark-2, 'filter' — фильтр списка. */
    labelVariant?: LabelVariant;
  };

export const InputTheme = {
  classNames: {
    root: classes.root,
    input: classes.input,
    innerInput: classes.innerInput,
    error: classes.error,
    label: classes.label,
    description: classes.description,
    required: classes.required,
    wrapper: classes.wrapper,
    section: classes.section,
  },
  vars: (theme: MantineTheme, props: InputProps) => fieldWrapperVars(props),
};

export type InputSize = 'lg' | 'md' | 'sm' | 'xs' | 'xl';

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      size = 'md',
      inputWrapperOrder = ['label', 'input', 'description', 'error'],
      hint,
      label,
      description,
      error,
      match,
      clearable,
      rightSection,
      required,
      value,
      withErrorText = true,
      onClear,
      labelVariant,
      ...props
    },
    ref,
  ) => {
    // Без useCallback: мемоизация замораживала бы props.onChange из рендера,
    // на котором последний раз менялся match, и обработчик уходил бы в stale
    // замыкание родителя (обёртка ниже всё равно создаётся заново каждый рендер).
    const validateAndSetValue = (e: React.ChangeEvent<HTMLInputElement>) => {
      const {
        target: { value },
      } = e;
      const re = new RegExp(match || '');
      if (re.test(value)) {
        if (!isControlled) setUncontrolledValue(value);
        props?.onChange?.(value);
      }
    };

    // Неуправляемое поле (только `defaultValue`, как «Номер заявки» на
    // /selection) не даёт `value` — data-filled и крестик очистки раньше
    // смотрели только на проп `value` и никогда не включались (P2-3 ревью
    // волны 1). Заводим локальное состояние ровно на этот случай, не трогая
    // поведение управляемого поля.
    const isControlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState(
      (props as { defaultValue?: unknown }).defaultValue ?? '',
    );
    const currentValue = isControlled ? value : uncontrolledValue;

    const isFilled =
      labelVariant === 'filter' && isFilterValueFilled(currentValue);

    return (
      <MantineInput
        size={size}
        inputWrapperOrder={inputWrapperOrder}
        ref={ref}
        description={description ? <span>{description}</span> : null}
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
        {...props}
        onChange={(e) => {
          validateAndSetValue(e);
        }}
        value={value}
        required={required}
        // Mantine по умолчанию не пропускает клики в правую секцию
        // (`rightSectionPointerEvents: "none"`) — крестик очистки рисовался,
        // но не реагировал на клик (P2-c финального ревью 17.09).
        rightSectionPointerEvents={
          clearable && currentValue ? 'all' : undefined
        }
        rightSection={
          clearable && currentValue ? (
            <IconX
              aria-label="Clear input"
              onClick={() => {
                if (!isControlled) setUncontrolledValue('');
                props?.onChange?.('');
                onClear?.();
              }}
              stroke={2}
              size={16}
              style={{
                display: currentValue ? undefined : 'none',
                cursor: 'pointer',
              }}
            />
          ) : (
            rightSection
          )
        }
        wrapperProps={{
          ...(isFilled ? { 'data-filled': true } : {}),
        }}
        styles={{
          wrapper: {
            ...(withErrorText ? {} : { marginBottom: 0 }),
          },
        }}
        labelProps={{ 'data-label-variant': labelVariant ?? 'default' }}
        label={
          hint ? (
            <Flex gap={8}>
              <span>{label}</span>
              <Hint
                size={size as HintSize}
                label={hint}
                color="var(--mantine-color-grey-5)"
              />
            </Flex>
          ) : (
            label && <span>{label}</span>
          )
        }
        errorProps={withErrorText ? {} : { display: 'none' }}
      />
    );
  },
);
