import {
  Text as MantineText,
  TextProps as MantineTextProps,
} from '@mantine/core';
import React, { FC, forwardRef } from 'react';
import { TextSize } from '../theme-provider/theme';
import classes from './text.module.css';
import cx from 'clsx';

interface TextProps extends MantineTextProps {
  children?: React.ReactNode;
  size?: TextSize;
  component?: any;
  breakSpaces?: boolean;
  noWrap?: boolean;
  overflowEllipsis?: boolean;
  onDoubleClick?: (e: any) => void;
}

/** Basic text component */
export const Text: FC<TextProps> = forwardRef<any, TextProps>(
  (
    {
      size = 'm',
      children,
      style,
      breakSpaces,

      overflowEllipsis,
      noWrap,
      ...rest
    },
    ref,
  ) => {
    return (
      <MantineText
        fz={size}
        style={(theme) => ({
          whiteSpace: breakSpaces ? 'break-spaces' : 'normal',
          lineHeight: theme.other.lineHeights[size],
          textWrap: 'pretty',
          ...style,
        })}
        className={cx(
          overflowEllipsis && classes.overflowEllipsis,
          noWrap && classes.noWrap,
        )}
        lang="ru"
        {...rest}
        ref={ref}
      >
        {children}
      </MantineText>
    );
  },
);
