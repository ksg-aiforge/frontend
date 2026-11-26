import React from 'react';
import { Flex } from '@mantine/core';
import { Badge, BadgeColor } from '../../../../../badge';
import { Text } from '../../../../../text';
export interface BadgeCellProps {
  value?: string[] | null;
  color?: BadgeColor;
  size?: 's' | 'm';
}

export const BadgeCell: React.FC<BadgeCellProps> = ({
  value,
  color = BadgeColor.GREY_LIGHT,
  size = 's',
}) => {
  const labels = value ?? [];
  if (labels.length === 1 && labels[0] === 'Все') {
    return (
      <Text style={{ color: 'var(--mantine-color-dark-3)' }} size="m">
        {labels[0]}
      </Text>
    );
  }
  if (!labels.length) {
    return (
      <Text style={{ color: 'var(--mantine-color-dark-3)' }} size="m">
        —
      </Text>
    );
  }
  return (
    <Flex gap={8} wrap="wrap" align="center">
      {labels.map((label: string, i: number) => (
        <Badge key={`${i}-${label}`} text={label} color={color} size={size} />
      ))}
    </Flex>
  );
};
