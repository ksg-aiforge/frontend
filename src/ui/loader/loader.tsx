import {
  Loader as MantineLoader,
  LoaderProps as MantineLoaderProps,
} from '@mantine/core';
import { CSSProperties, FC, forwardRef } from 'react';
import cx from 'clsx';
import classes from './loader.module.css';

export type LoaderKind = 'primary' | 'secondary';

const COLOR: Record<LoaderKind, string> = {
  primary: 'ink.9', // кольцо ink
  secondary: 'var(--mantine-color-black)', // чёрный
};

// Трек по умолчанию — базовый цвет с прозрачностью (бледная «пройденная» часть).
const TRACK: Record<LoaderKind, string> = {
  primary: 'rgba(19, 20, 15, 0.15)', // кольцо ink @ 15%
  secondary: 'rgba(0, 0, 0, 0.2)', // бледно-чёрный
};

export interface LoaderProps extends Omit<MantineLoaderProps, 'color' | 'style'> {
  /** Цвет спиннера: primary — кольцо ink (дефолт), secondary — чёрный. */
  kind?: LoaderKind;
  /** Переопределить цвет напрямую (приоритетнее kind). */
  color?: MantineLoaderProps['color'];
  style?: CSSProperties;
  /**
   * Цвет «трека» — полного кольца под крутящейся дугой. По умолчанию берётся
   * из `kind` (бледная версия основного цвета); можно переопределить или
   * отключить, передав `null`.
   */
  trackColor?: string | null;
}

/**
 * Брендовый спиннер — форк овального лоадера Mantine: тонкая обводка, цвет по
 * `kind` (primary=кольцо ink по умолчанию, secondary=чёрный). Размер передаётся в
 * `size` (число = px). `trackColor` подсвечивает «пройденную» часть кольца.
 * Любой проп Mantine-Loader можно переопределить.
 */
export const Loader: FC<LoaderProps> = forwardRef<HTMLSpanElement, LoaderProps>(
  ({ kind = 'primary', color, trackColor, className, style, ...props }, ref) => {
    // null отключает трек; undefined → дефолт из kind.
    const track = trackColor === undefined ? TRACK[kind] : trackColor;
    return (
      <MantineLoader
        ref={ref}
        color={color ?? COLOR[kind]}
        className={cx(classes.root, className)}
        data-track={track ? '' : undefined}
        style={track ? { '--loader-track-color': track, ...style } : style}
        {...props}
      />
    );
  },
);

Loader.displayName = 'Loader';
