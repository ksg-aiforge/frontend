import React, { useState, useEffect } from 'react';
import { Box, Flex, Popover, Stack } from '@mantine/core';
import {
  IconFilter,
  IconMathGreater,
  IconMathLower,
  IconX,
} from '@tabler/icons-react';
import { Input } from '../../../input';
import { Button } from '../../../button';
import { Text } from '../../../text';

export interface RangeFilterValue {
  min?: string;
  max?: string;
  exception?: string;
}

export interface ColumnFilterRangeProps {
  columnId: string;
  columnLabel: string;
  activeFilterValue: RangeFilterValue;
  onFilterChange: (columnId: string, value: RangeFilterValue) => void;
}

const ICON_PROPS = {
  size: 16,
  stroke: 1.5,
  color: 'var(--mantine-color-dark-2)',
};

export const ColumnFilterRange: React.FC<ColumnFilterRangeProps> = ({
  columnId,
  columnLabel,
  activeFilterValue,
  onFilterChange,
}) => {
  const [filterOpened, setFilterOpened] = useState(false);
  const [inputValues, setInputValues] = useState<RangeFilterValue>({
    min: '',
    max: '',
    exception: '',
  });

  // Update input values when active filter changes
  useEffect(() => {
    setInputValues({
      min: activeFilterValue?.min || '',
      max: activeFilterValue?.max || '',
      exception: activeFilterValue?.exception || '',
    });
  }, [activeFilterValue]);

  const handleInputChange = (key: keyof RangeFilterValue, value: string) => {
    setInputValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyFilter = () => {
    onFilterChange(columnId, {
      min: inputValues.min?.trim() || '',
      max: inputValues.max?.trim() || '',
      exception: inputValues.exception?.trim() || '',
    });
    setFilterOpened(false);
  };

  const handleClearFilter = () => {
    const emptyValues = { min: '', max: '', exception: '' };
    setInputValues(emptyValues);
    onFilterChange(columnId, emptyValues);
    setFilterOpened(false);
  };

  const handleCancel = () => {
    setInputValues({
      min: activeFilterValue?.min || '',
      max: activeFilterValue?.max || '',
      exception: activeFilterValue?.exception || '',
    });
    setFilterOpened(false);
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleApplyFilter();
    }
  };

  const rows = [
    {
      icon: <IconMathLower {...ICON_PROPS} />,
      key: 'min' as const,
      label: 'Нижнюю границу расширить на',
    },
    {
      icon: <IconMathGreater {...ICON_PROPS} />,
      key: 'max' as const,
      label: 'Верхнюю границу расширить на',
    },
    {
      icon: <IconX {...ICON_PROPS} />,
      key: 'exception' as const,
      label: 'Исключения',
    },
  ];

  const activeFilter = Object.values(activeFilterValue).some((v) => v !== '');

  return (
    <Popover
      opened={filterOpened}
      onChange={setFilterOpened}
      position="bottom"
      withArrow
      shadow="md"
      width={300}
    >
      <Popover.Target>
        <Box
          onClick={(e) => {
            setFilterOpened((o) => !o);
          }}
          style={{
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            marginLeft: '4px',
          }}
        >
          <IconFilter
            size={16}
            stroke={1.5}
            style={{
              color: 'var(--mantine-color-dark-2)',

              ...(activeFilter
                ? { visibility: 'visible', fill: 'var(--mantine-color-dark-2)' }
                : {}),
            }}
          />
        </Box>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap={12}>
          {rows.map((row) => (
            <Flex key={row.key} align="center" gap={8}>
              {row.icon}
              <Input
                placeholder={row.label}
                value={inputValues[row.key] || ''}
                onChange={(value) => handleInputChange(row.key, value)}
                onKeyDown={handleKeyPress}
                size="sm"
                style={{ flex: 1 }}
              />
            </Flex>
          ))}

          <Flex gap={8} justify="flex-end">
            <Button size="sm" kind="secondary" onClick={handleCancel}>
              Закрыть
            </Button>
            {activeFilter && (
              <Button size="sm" kind="secondary" onClick={handleClearFilter}>
                Очистить
              </Button>
            )}
            <Button size="sm" onClick={handleApplyFilter}>
              ОК
            </Button>
          </Flex>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
};
