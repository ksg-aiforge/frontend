import React, { forwardRef } from 'react';
import {
  Flex,
  NumberInput as MantineNumberInput,
  NumberInputProps as MantineNumberInputProps,
  MantineTheme,
} from '@mantine/core';

import classes from './number-input.module.css';
import { Hint, HintSize } from '../hint';
import { Text } from '../text';
import { IconAlertCircle, IconX } from '@tabler/icons-react';
import { InputSize } from '../input';
import { fieldWrapperVars } from '../input/field-size';

export type NumberInputProps = Omit<MantineNumberInputProps, 'onChange'> &
  React.RefAttributes<HTMLInputElement> & {
    hint?: string;
    match?: string;
    size?: InputSize;
    clearable?: boolean;
    onChange?: (value: string | number) => void;
  };

export const NumberInputTheme = {
  classNames: {
    input: classes.input,
    error: classes.error,
    label: classes.label,
    description: classes.description,
    required: classes.required,
    wrapper: classes.wrapper,
  },
  vars: (theme: MantineTheme, props: NumberInputProps) =>
    fieldWrapperVars(props),
};

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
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
      ...props
    },
    ref,
  ) => {
    // Без useCallback: deps не включали props.onChange, из-за чего обработчик
    // замораживался и звал stale-замыкание родителя.
    const validateAndSetValue = (value: number | string) => {
      props?.onChange?.(value);
    };

    return (
      <MantineNumberInput
        size={size}
        inputWrapperOrder={inputWrapperOrder}
        ref={ref}
        description={description ? <Text size="s">{description}</Text> : null}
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
        value={value ?? undefined}
        required={required}
        rightSection={
          clearable ? (
            <IconX
              aria-label="Clear input"
              onClick={() => props?.onChange?.('')}
              stroke={1.5}
              style={{
                display: value ? undefined : 'none',
                cursor: 'pointer',
                color: 'var(--mantine-color-grey-9)',
              }}
            />
          ) : (
            rightSection
          )
        }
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
      />
    );
  },
);
