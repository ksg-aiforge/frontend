'use client';

import React from 'react';
import { Text } from '../text';
import { TextLink } from '../text-link';
import { IconX } from '@tabler/icons-react';

export interface ResetFiltersButtonProps {
  /** Показывать ссылку: хотя бы один фильтр отличается от состояния по умолчанию. */
  visible: boolean;
  onReset: () => void;
  /** Текст ссылки */
  label?: string;
  style?: React.CSSProperties;
}

/** Ссылка «Сбросить фильтры» (Dealmate; здесь видимость и сброс решает вызывающий). */
export const ResetFiltersButton: React.FC<ResetFiltersButtonProps> = ({
  visible,
  onReset,
  label = 'Сбросить фильтры',
  style,
}) => {
  if (!visible) return null;
  return (
    <TextLink
      mb={2}
      ml={16}
      style={{ display: 'flex', alignItems: 'center', gap: 4, ...style }}
      onClick={onReset}
    >
      <Text> {label}</Text>
      <IconX size={16} />
    </TextLink>
  );
};
