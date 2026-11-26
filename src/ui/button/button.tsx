import { FC, PropsWithChildren, forwardRef } from 'react';
import {
  Button as MantineButton,
  ButtonProps as MantineButtonProps,
  MantineTheme,
  createPolymorphicComponent,
  useMantineTheme,
} from '@mantine/core';
import classes from './button.module.css';
import cx from 'clsx';
import { Loader } from '../loader';
import { resolveButtonKind, type ButtonKind } from './button-kind';

export type { ButtonKind };
export type ButtonSize = 'xl' | 'lg' | 'md' | 'sm' | 'xs';

// Кнопки — полностью скруглённые пилюли (концепция «Правила и токены»:
// «кнопка — пилюля, иконочная кнопка — круг», владелец 21.09). 999 — радиус
// заведомо больше половины высоты любого размера.
const PILL_RADIUS = 999;
const radii = {
  xl: PILL_RADIUS,
  lg: PILL_RADIUS,
  md: PILL_RADIUS,
  sm: PILL_RADIUS,
  xs: PILL_RADIUS,
};

export const ButtonTheme = {
  classNames: {
    root: classes.root,
    section: classes.section,
    label: classes.label,
  },
  //TODO: move fontSize and Radii here when will be styles refactor
  vars: (theme: MantineTheme, props: ButtonProps) => {
    if (props.size === 'xl' || props.size === 'lg') {
      return {
        root: {
          '--button-height': '46px',
        },
      };
    }

    if (props.size === 'md') {
      return {
        root: {
          '--button-height': '42px',
        },
      };
    }

    if (props.size === 'sm') {
      return {
        root: {
          '--button-height': '38px',
        },
      };
    }

    if (props.size === 'xs') {
      return {
        root: {
          '--button-height': '32px',
        },
      };
    }

    return { root: {} };
  },
};

export interface ButtonProps extends MantineButtonProps {
  kind?: ButtonKind;
  size?: ButtonSize;
  loading?: boolean;
  onlyIcon?: boolean;
}

const _Button: FC<PropsWithChildren<ButtonProps>> = forwardRef(
  (
    {
      children,
      kind = 'primary',
      size = 'sm',
      loading = false,
      radius = size,
      leftSection,
      onlyIcon,
      className,
      ...rest
    },
    ref,
  ) => {
    const theme = useMantineTheme();
    const resolvedKind = resolveButtonKind(kind);

    // Размер текста — числом концепции (спека §8.1), вес веса — по виду, в CSS-классе (.dashed и т.д.).
    const fontSize = {
      xs: {
        fontSize: '13px',
        lineHeight: theme.other.lineHeights.s,
      },
      sm: {
        fontSize: '13.5px',
        lineHeight: theme.other.lineHeights.s,
      },
      md: {
        fontSize: '13.5px',
        lineHeight: theme.other.lineHeights.s,
      },
      lg: {
        fontSize: '13.5px',
        lineHeight: theme.other.lineHeights.m,
      },
      xl: {
        fontSize: '13.5px',
        lineHeight: theme.other.lineHeights.m,
      },
    };

    return (
      <MantineButton
        ref={ref as any}
        size={size}
        radius={radii[size]}
        leftSection={!loading && leftSection}
        {...rest}
        className={cx(
          classes[resolvedKind],
          onlyIcon && size === 'xs' && classes.onlyIcon,
          loading && classes.loading,
          className,
        )}
        styles={{
          ...rest.styles,
          root: {
            padding:
              loading || onlyIcon
                ? theme.other.onlyIconSpace[size]
                : leftSection
                  ? theme.other.buttonSpaceWithIcon[size]
                  : theme.other.buttonSpace[size],
            transition: 'background-color .2s ease-in-out',
            ...fontSize[size],
          },
          section:
            resolvedKind === 'dashed'
              ? { width: '15px', height: '15px' }
              : {
                  width: size === 'lg' ? '24px' : '20px',
                  height: size === 'lg' ? '24px' : '20px',
                },
        }}
      >
        {
          <>
            {loading && (
              <Loader
                kind="secondary"
                {...(resolvedKind === 'action'
                  ? {
                      // На тёмной заливке action (ink-9) тёмный спиннер по умолчанию не виден — светлый.
                      color: 'surface.0',
                      trackColor: 'rgba(255, 255, 255, 0.25)',
                    }
                  : {})}
                size={20}
                style={{ marginRight: 5 }}
              />
            )}
            {children}
          </>
        }
      </MantineButton>
    );
  },
);

export const Button = createPolymorphicComponent<'button', ButtonProps>(
  _Button,
);
