import React, { forwardRef } from 'react';
import {
  Flex,
  TagsInput as MantineTagsInput,
  TagsInputProps as MantineTagsInputProps,
  MantineTheme,
} from '@mantine/core';

import classes from './tags-input.module.css';
import { Hint, HintSize } from '../hint';
import { Text } from '../text';
import { InputSize } from '../input';
import { fieldWrapperVars } from '../input/field-size';

export type TagsInputProps = Omit<MantineTagsInputProps, 'onChange'> &
  React.RefAttributes<HTMLInputElement> & {
    hint?: string;
    size?: InputSize;
    onChange?: (value: string[]) => void;
  };

export const TagsInputTheme = {
  classNames: {
    root: classes.root,
    input: classes.input,
    label: classes.label,
    pill: classes.pill,
    required: classes.required,
    error: classes.error,
    description: classes.description,
  },
  vars: (theme: MantineTheme, props: TagsInputProps) =>
    fieldWrapperVars(props),
};

export const TagsInput = forwardRef<HTMLInputElement, TagsInputProps>(
  (
    {
      size = 'md',
      inputWrapperOrder = ['label', 'input', 'description', 'error'],
      hint,
      label,
      description,
      error,
      required,
      value,
      ...props
    },
    ref,
  ) => {
    return (
      <MantineTagsInput
        size={size}
        inputWrapperOrder={inputWrapperOrder}
        ref={ref}
        description={description ? <Text size="s">{description}</Text> : null}
        error={error ? <Text>{error}</Text> : null}
        {...props}
        value={value}
        required={required}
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
