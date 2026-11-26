import React, { forwardRef, useCallback } from 'react';
import {
  Flex,
  Textarea as MantineTextArea,
  TextareaProps as MantineTextAreaProps,
  MantineTheme,
  useMantineTheme,
} from '@mantine/core';

import classes from './text-area.module.css';
import { Hint, HintSize } from '../hint';
import { Title } from '../title';
import { IconAlertCircle, IconX } from '@tabler/icons-react';
import { Button } from '../button';

export type TextAreaProps = Omit<MantineTextAreaProps, 'onChange'> &
  React.RefAttributes<HTMLTextAreaElement> & {
    hint?: string;
    match?: string;
    size?: TextAreaSize;
    clearable?: boolean;
    onChange?: (value: string) => void;
  };

export const TextAreaTheme = {
  classNames: {
    input: classes.input,
    error: classes.error,
    label: classes.label,
    description: classes.description,
    required: classes.required,
    wrapper: classes.wrapper,
    section: classes.section,
  },
  //TODO: move fontSize and Radii here when will be styles refactor
  vars: (theme: MantineTheme, props: TextAreaProps) => {
    if (props.size === 'lg') {
      return {
        wrapper: {
          '--input-height': '52px',
          '--input-padding-y': '14px',
          ...(props.rightSection ? {} : { '--_input-padding-right': '16px' }),
          ...(props.leftSection ? {} : { '--_input-padding-left': '16px' }),
          '--input-label-size': '16px',
        },
      };
    }

    if (props.size === 'md') {
      return {
        wrapper: {
          '--input-padding-y': '12px',
          ...(props.rightSection ? {} : { '--_input-padding-right': '12px' }),
          ...(props.leftSection ? {} : { '--_input-padding-left': '12px' }),
          '--input-height': '44px',
        },
      };
    }

    if (props.size === 'sm') {
      return {
        wrapper: {
          '--input-padding-y': '8px',
          ...(props.rightSection ? {} : { '--_input-padding-right': '12px' }),
          ...(props.leftSection ? {} : { '--_input-padding-left': '12px' }),
          '--input-height': '36px',
        },
      };
    }

    return { root: {} };
  },
};

export type TextAreaSize = 'lg' | 'md' | 'sm' | 'xs';

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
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
      autosize = true,
      ...props
    },
    ref,
  ) => {
    const theme = useMantineTheme();
    const validateAndSetValue = useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const {
          target: { value },
        } = e;
        const re = new RegExp(match || '');
        if (re.test(value)) {
          props?.onChange?.(value);
        }
      },
      [match],
    );

    const fontSize = {
      xs: {
        fontSize: 'var(--mantine-font-size-sm)',
        lineHeight: theme.other.lineHeights.s,
      },
      sm: {
        fontSize: 'var(--mantine-font-size-sm)',
        lineHeight: theme.other.lineHeights.s,
      },
      md: {
        fontSize: 'var(--mantine-font-size-sm)',
        lineHeight: theme.other.lineHeights.s,
      },
      lg: {
        fontSize: 'var(--mantine-font-size-md)',
        lineHeight: theme.other.lineHeights.m,
      },
    };

    return (
      <MantineTextArea
        size={size}
        inputWrapperOrder={inputWrapperOrder}
        ref={ref}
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
        autosize={autosize}
        {...props}
        onChange={(e) => {
          validateAndSetValue(e);
        }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            e.stopPropagation();

            const el = e.currentTarget;
            const currentValue = String(value ?? '');
            const newline = currentValue.includes('\r\n') ? '\r\n' : '\n';

            const start = el.selectionStart ?? currentValue.length;
            const end = el.selectionEnd ?? start;

            const nextValue =
              currentValue.slice(0, start) + newline + currentValue.slice(end);

            props?.onChange?.(nextValue);

            const nextCaret = start + newline.length;
            requestAnimationFrame(() => {
              try {
                el.setSelectionRange(nextCaret, nextCaret);
              } catch {
                // ignore (e.g. element unmounted or not focusable)
              }
            });
          }
        }}
        value={value}
        required={required}
        rightSection={
          clearable ? (
            <IconX
              aria-label="Clear textarea"
              onClick={() => props?.onChange?.('')}
              stroke={1.5}
              style={{
                display: value ? undefined : 'none',
                cursor: 'pointer',
                color: 'var(--mantine-color-grey-9)',
                position: 'absolute',
                top: '-2px',
                right: '2px',
              }}
            />
          ) : (
            rightSection
          )
        }
        styles={{
          input: {
            ...fontSize[size],
          },
        }}
        labelProps={{ 'data-label-variant': 'default' }}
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
