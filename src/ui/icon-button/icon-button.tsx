import { FC, PropsWithChildren, forwardRef } from 'react';
import {
  Button as MantineButton,
  ButtonProps as MantineButtonProps,
  createPolymorphicComponent,
} from '@mantine/core';
import { Loader } from '../loader';
import classes from './icon-button.module.css';
import cx from 'clsx';
import { ButtonSize } from '../button';
import { resolveIconButtonKind, type IconButtonKind } from './icon-button-kind';

export type { IconButtonKind };

export interface IconButtonProps extends MantineButtonProps {
  kind?: IconButtonKind;
  loading?: boolean;
  size?: ButtonSize;
}

const HEIGHT = {
  xl: 46,
  lg: 42,
  md: 38,
  sm: 32,
  xs: 24,
};

const WIDTH = {
  xl: 46,
  lg: 42,
  md: 38,
  sm: 32,
  xs: 24,
};

// Размер спиннера чуть меньше кнопки, чтобы не упирался в края.
const LOADER_SIZE = {
  xl: 22,
  lg: 20,
  md: 18,
  sm: 16,
  xs: 12,
};

export const _IconButton: FC<PropsWithChildren<IconButtonProps>> = forwardRef(
  (
    {
      children,
      loading = false,
      kind = 'primary',
      size = 'md',
      leftSection,
      className,
      ...rest
    },
    ref,
  ) => {
    return (
      <MantineButton
        ref={ref as any}
        leftSection={!loading && leftSection}
        {...rest}
        data-size={size}
        className={cx(classes.root, classes[resolveIconButtonKind(kind)], className)}
        styles={{
          root: {
            padding: 0,
            transition: 'background-color .2s ease-in-out',
            fontWeight: 400,
            height: HEIGHT[size],
            width: WIDTH[size],
          },
        }}
      >
        {loading ? <Loader kind="secondary" size={LOADER_SIZE[size]} /> : children}
      </MantineButton>
    );
  },
);

export const IconButton = createPolymorphicComponent<'button', IconButtonProps>(
  _IconButton,
);
