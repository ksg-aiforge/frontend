import {
  Text as MantineText,
  TextProps as MantineTextProps,
} from '@mantine/core';
import React, { FC } from 'react';
import { TextSize } from '../theme-provider/theme';
import classes from './text-link.module.css';
import cx from 'clsx';

interface TextLinkProps extends MantineTextProps {
  children?: React.ReactNode;
  size?: TextSize;
  component?: any;
  disabled?: boolean;
  onClick?(e: any): void;
  /** Нативный `type` кнопки при `component="button"` — не даёт ей сработать как submit. */
  type?: string;
  /** AI-Forge (round 4b): anchor attributes for `component="a"` (Dealmate passes them through `next/link`). */
  href?: string;
  target?: string;
  rel?: string;
}

export const TextLink: FC<TextLinkProps> = ({
  size = 'm',
  children,
  style,
  className,
  ...rest
}) => (
  <MantineText
    fz={size}
    className={cx(classes.link, rest.disabled && classes.disabled, className)}
    style={(theme) => ({
      lineHeight: theme.other.lineHeights[size],
      ...style,
    })}
    {...rest}
  >
    {children}
  </MantineText>
);
