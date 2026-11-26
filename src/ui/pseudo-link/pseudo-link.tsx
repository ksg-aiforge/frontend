import {
  Text as MantineText,
  TextProps as MantineTextProps,
} from '@mantine/core';
import React, { FC } from 'react';
import cx from 'clsx';
import classes from './pseudo-link.module.css';

export interface PseudoLinkProps extends MantineTextProps {
  children?: React.ReactNode;
  component?: any;
  disabled?: boolean;
  onClick?(e: any): void;
}

/**
 * Текст-действие с пунктирным подчёркиванием: сброс, разворачивание,
 * переключение — то, что никуда не ведёт. Отсюда и название: выглядит как
 * ссылка, ссылкой не является. Для настоящих переходов есть TextLink,
 * который занимает синий цвет ссылок.
 *
 * Рендерится тем, что передали в component. По умолчанию Mantine Text — это
 * <p>, поэтому внутри кнопок и заголовков передавайте component="span".
 */
export const PseudoLink: FC<PseudoLinkProps> = ({
  children,
  className,
  disabled,
  ...rest
}) => (
  <MantineText
    className={cx(classes.link, disabled && classes.disabled, className)}
    {...rest}
  >
    {children}
  </MantineText>
);
