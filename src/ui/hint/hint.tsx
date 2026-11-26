import { forwardRef, ReactNode, isValidElement, cloneElement } from 'react';
import { IconHelp } from '@tabler/icons-react';
import { Tooltip } from '../tooltip';
import { TooltipProps } from '@mantine/core';

export type HintSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export interface HintProp extends Omit<TooltipProps, 'children' | 'target'> {
  label: ReactNode;
  color?: string;
  size?: HintSize;
  target?: ReactNode;
  maxWidth?: number | string;
  disabled?: boolean;
}

const sizes = {
  md: 20,
  sm: 20,
  xs: 20,
  lg: 20,
  xl: 24,
};

export const Hint = forwardRef<HTMLElement, HintProp>(
  ({ label, color, size = 'xl', target, maxWidth, disabled, ...rest }, ref) => (
    <Tooltip
      label={label}
      multiline
      transitionProps={{ duration: 200 }}
      position="bottom"
      style={{ maxWidth: maxWidth || 400 }}
      disabled={disabled}
      {...rest}
    >
      {target && isValidElement(target)
        ? cloneElement(
            target as React.ReactElement<{ ref?: React.Ref<HTMLElement> }>,
            { ref },
          )
        : target || (
            <IconHelp
              size={sizes[size]}
              stroke={1.5}
              style={{
                cursor: 'pointer',
                color: color,
              }}
            />
          )}
    </Tooltip>
  ),
);
Hint.displayName = 'Hint';
