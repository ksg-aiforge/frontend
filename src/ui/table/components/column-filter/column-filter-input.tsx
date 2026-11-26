import React, { useState, useEffect } from 'react';
import { Box, Flex, Popover, Stack } from '@mantine/core';
import { IconFilter } from '@tabler/icons-react';
import { Input } from '../../../input';
import { Button } from '../../../button';

export interface ColumnFilterInputProps {
  columnId: string;
  columnLabel: string;
  hasActiveFilter: boolean;
  activeFilterValue: string;
  onFilterChange: (columnId: string, value: string[]) => void;
}

export const ColumnFilterInput: React.FC<ColumnFilterInputProps> = ({
  columnId,
  columnLabel,
  hasActiveFilter,
  activeFilterValue,
  onFilterChange,
}) => {
  const [filterOpened, setFilterOpened] = useState(false);
  const [inputValue, setInputValue] = useState('');

  // Update input value when active filter changes
  useEffect(() => {
    setInputValue(activeFilterValue || '');
  }, [activeFilterValue]);

  const handleApplyFilter = () => {
    onFilterChange(columnId, [inputValue.trim()]);
    setFilterOpened(false);
  };

  const handleClearFilter = () => {
    setInputValue('');
    onFilterChange(columnId, []);
    setFilterOpened(false);
  };

  const handleCancel = () => {
    setInputValue(activeFilterValue || '');
    setFilterOpened(false);
  };

  const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleApplyFilter();
    }
  };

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

              ...(hasActiveFilter
                ? { visibility: 'visible', fill: 'var(--mantine-color-dark-2)' }
                : {}),
            }}
          />
        </Box>
      </Popover.Target>
      <Popover.Dropdown>
        <Stack gap={12}>
          <Input
            placeholder={`Фильтр: ${columnLabel}`}
            value={inputValue}
            onChange={(value) => setInputValue(value)}
            onKeyDown={handleKeyPress}
            size="sm"
            autoFocus
          />

          <Flex gap={8} justify="flex-end">
            <Button size="sm" kind="secondary" onClick={handleCancel}>
              Закрыть
            </Button>
            {hasActiveFilter && (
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
