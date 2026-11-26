import { FC, forwardRef } from 'react';
import {
  Flex,
  Checkbox as MantineCheckbox,
  CheckboxProps as MantineCheckboxProps,
  CSSProperties,
} from '@mantine/core';
import { IconMinus } from '@tabler/icons-react';
import classes from './checkbox.module.css';
import { Hint, HintSize } from '../hint';
import { Text } from '../text';

export const CheckboxTheme = {
  classNames: {
    body: classes.body,
    input: classes.input,
    icon: classes.icon,
    label: classes.label,
    root: classes.root,
    labelWrapper: classes.labelWrapper,
  },
};

export type CheckboxProps = MantineCheckboxProps & {
  hint?: string;
  labelOverflowEllipsis?: boolean;
  containerStyle?: CSSProperties;
};

export const Checkbox = forwardRef<HTMLDivElement, CheckboxProps>(
  (
    { hint, size, label, labelOverflowEllipsis, containerStyle, ...rest },
    ref,
  ) => {
    return (
      <Flex ref={ref} gap={8} align="center" style={containerStyle}>
        <MantineCheckbox
          size={size}
          icon={({ indeterminate, className }) =>
            indeterminate ? (
              <IconMinus className={className} />
            ) : (
              <svg
                className={className}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2.4}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {/* галка симметрична относительно центра viewBox (у IconCheck путь смещён вправо-вниз) */}
                <path d="M5 12.5l4.5 4.5l9.5 -10" />
              </svg>
            )
          }
          label={
            label && (
              <Text overflowEllipsis={!!labelOverflowEllipsis}>{label}</Text>
            )
          }
          {...rest}
        />
        {hint && (
          <Hint
            size={size as HintSize}
            label={hint}
            color="var(--mantine-color-grey-5)"
          />
        )}
      </Flex>
    );
  },
);
