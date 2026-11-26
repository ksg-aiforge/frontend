import { FC, useState } from 'react';
import {
  Flex,
  Popover as MantinePopover,
  PopoverProps as MantinePopoverProps,
  FloatingPosition,
} from '@mantine/core';
import { Title } from '../title';
import { Text } from '../text';
import classes from './popover.module.css';
import { IconButton } from '../icon-button';
import { IconClose } from '../assets/icons/icon-close';

export interface TooltipFormProps
  extends Omit<MantinePopoverProps, 'children'> {
  trigger?: React.ReactElement;
  title?: string;
  text?: string;
  bottom?: string | React.ReactElement;
  withCloseButton?: boolean;
  onCancel?: () => void;
}

export const PopoverTheme = {
  classNames: {
    arrow: classes.arrow,
  },
};

export const Popover: FC<TooltipFormProps> = ({
  trigger,
  title,
  text,
  bottom,
  width = 300,
  position = 'bottom',
  withCloseButton,
  onCancel,
  offset = 4,
  ...rest
}) => {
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
      return 20;
    }
    return 32;
  };

  const [currentPosition, setCurrentPosition] = useState(position);

  return (
    <MantinePopover
      {...rest}
      styles={{
        dropdown: {
          width: '50px',
        },
      }}
      width={width}
      arrowSize={10}
      offset={offset}
      // position={position}
      // onPositionChange={(position) => {
      //   setCurrentPosition(position);
      // }}
      classNames={{
        // arrow: getArrowClass(currentPosition),
        dropdown: classes.dropdown,
      }}
    >
      <MantinePopover.Target>{trigger}</MantinePopover.Target>

      <MantinePopover.Dropdown styles={{ dropdown: { width: Number(width) } }}>
        <Flex direction="column" gap={12}>
          {withCloseButton && (
            <IconButton
              onClick={onCancel}
              size="xs"
              kind="grey"
              className={classes.closeButton}
            >
              <IconClose />
            </IconButton>
          )}
          <Flex direction="column" gap={4}>
            <Title order={5}>{title}</Title>
            <Text
              size="s"
              style={{
                color: 'var(--mantine-color-black)',
                whiteSpace: 'break-spaces',
              }}
            >
              {text}
            </Text>
          </Flex>
          {bottom}
        </Flex>
      </MantinePopover.Dropdown>
    </MantinePopover>
  );
};
