import {
  FloatingPosition,
  Tooltip as MantineTooltip,
  TooltipProps,
} from '@mantine/core';
import { FC, forwardRef, useState } from 'react';
import classes from './tooltip.module.css';

export const TooltipTheme = {
  classNames: {
    tooltip: classes.tooltip,
    title: classes.title,
    arrow: classes.arrow,
    description: classes.description,
  },
};

export const Tooltip: FC<TooltipProps> = forwardRef(
  ({ position = 'bottom', ...rest }) => {
    const getArrowClass = (position: FloatingPosition) => {
      if (position.includes('top')) {
        return classes.arrowTop;
      }
      if (position.includes('right')) {
        return classes.arrowRight;
      }
      if (position.includes('bottom')) {
        return classes.arrowBottom;
      }
      return classes.arrowRight;
    };

    const getArrowSizeByPosition = (position: FloatingPosition) => {
      if (position.includes('top') || position.includes('bottom')) {
        return 24;
      }
      return 26;
    };

    const [currentPosition, setCurrentPosition] = useState(position);
    return (
      <MantineTooltip
        onPositionChange={(position) => {
          setCurrentPosition(position);
        }}
        classNames={{
          arrow: getArrowClass(currentPosition),
        }}
        arrowSize={getArrowSizeByPosition(currentPosition)}
        radius={8}
        position={position}
        // AI-Forge (unification): one appearance in every place: no delay and no fade (the same as CELL_TOOLTIP_PROPS);
        // a caller may still pass its own.
        openDelay={0}
        closeDelay={0}
        transitionProps={{ duration: 0 }}
        {...rest}
      />
    );
  },
);
