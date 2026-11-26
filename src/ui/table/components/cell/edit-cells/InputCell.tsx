import { useMantineTheme } from '@mantine/core';
import React, { ComponentProps } from 'react';
import { InputSize } from '../../../../input';
import classes from '../cell.module.css';

export type InputCellProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'size'
> & {
  portalRef?: any;
  size?: InputSize;
};

export const InputCell = React.forwardRef<HTMLInputElement, InputCellProps>(
  ({ size = 'md', ...rest }, ref) => {
    const theme = useMantineTheme();
    const fontSize = {
      xs: {
        fontSize: theme.fontSizes.xs,
        lineHeight: theme.other.lineHeights.xs,
      },
      sm: {
        fontSize: theme.fontSizes.s3,
        lineHeight: theme.other.lineHeights.s3,
      },
      md: {
        fontSize: 'var(--mantine-font-size-sm)',
        lineHeight: theme.other.lineHeights.s,
      },
      lg: {
        fontSize: 'var(--mantine-font-size-md)',
        lineHeight: theme.other.lineHeights.m,
      },
      // 'xl' появился в InputSize (спека 2026-09-16 C4); значений под неё в этой
      // таблице нет, оставляем как у 'lg'.
      xl: {
        fontSize: 'var(--mantine-font-size-md)',
        lineHeight: theme.other.lineHeights.m,
      },
    };

    return (
      <input
        ref={ref}
        autoFocus
        className={classes.cellEditInput}
        style={{ ...fontSize[size] }}
        {...rest}
      />
    );
  },
);
