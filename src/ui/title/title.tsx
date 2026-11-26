import {
  Title as MantineTitle,
  TitleProps as MantineTitleProps,
} from '@mantine/core';
import { FC, forwardRef } from 'react';
import { TitleOrder } from '../theme-provider/theme';

export interface TitleProps extends Omit<MantineTitleProps, 'order'> {
  /** Defines H(x) where x === order */
  order?: TitleOrder;
  breakSpaces?: boolean;
}

/** Basic title component (H1, H2, etc.) */
export const Title: FC<TitleProps> = forwardRef<HTMLInputElement, TitleProps>(
  ({ order = 1, children, style, breakSpaces, ...rest }, ref) => {
    return (
      <MantineTitle
        order={order === 0 ? 1 : order}
        style={{
          whiteSpace: breakSpaces ? 'break-spaces' : 'normal',
          ...style,
          ...(order === 0
            ? {
                fontSize: 'var(--mantine-h0-font-size)',
                lineHeight: 'var(--mantine-h0-line-height)',
              }
            : {}),
        }}
        {...rest}
        ref={ref}
      >
        {children}
      </MantineTitle>
    );
  },
);
