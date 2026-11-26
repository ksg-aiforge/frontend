import { Flex, FlexProps } from '@mantine/core';

import classes from './badge.module.css';
import { Text } from '../text';
import cx from 'clsx';
import { BadgeColor, resolveBadgeClass } from './badge-color';

export { BadgeColor } from './badge-color';

export interface BadgeProps extends FlexProps {
  text: string;
  color?: BadgeColor;
  size?: BadgeSize;
  leftSection?: React.ReactNode;
}

export type BadgeSize = 's' | 'm';

export const Badge: React.FC<BadgeProps> = ({
  text,
  color = BadgeColor.NEUTRAL,
  size = 'm',
  leftSection,
  ...rest
}) => {
  return (
    <Flex
      align="center"
      className={cx(classes.badge, classes[resolveBadgeClass(color)])}
      h={size === 'm' ? 24 : 20}
      {...rest}
    >
      {leftSection}
      <Text
        size="s"
        fw={500}
        className={classes.text}
        style={{ fontFamily: 'var(--mantine-font-family-monospace)', whiteSpace: 'nowrap' }}
      >
        {text}
      </Text>
    </Flex>
  );
};
