import React, { useState, useEffect, useMemo } from 'react';
import { Box, Flex, Popover, Stack, ScrollArea } from '@mantine/core';
import { IconFilter } from '@tabler/icons-react';
import { Button } from '../../../button';
import { Checkbox } from '../../../checkbox';
import { Text } from '../../../text';
import { IOption } from '../../../dto';

export interface ColumnFilterMultiselectCheckboxProps {
  columnId: string;
  hasActiveFilter: boolean;
  activeFilterValues: string[];
  onFilterChange: (columnId: string, values: string[]) => void;
  options?: IOption[];
}

export const ColumnFilterMultiselectCheckbox: React.FC<
  ColumnFilterMultiselectCheckboxProps
> = ({
  columnId,
  hasActiveFilter,
  activeFilterValues,
  onFilterChange,
  options = [],
}) => {
  const [filterOpened, setFilterOpened] = useState(false);
  const [selectedValues, setSelectedValues] =
    useState<string[]>(activeFilterValues);

  const handleToggleValue = (value: string) => {
    setSelectedValues((prev) => {
      if (prev.includes(value)) {
        return prev.filter((v) => v !== value);
      } else {
        if (value === '0') {
          return ['0'];
        } else {
          return [...prev.filter((v) => v !== '0'), value];
        }
      }
    });
  };

  const handleSelectAll = () => {
    setSelectedValues(options.map((opt) => opt.value));
  };

  const handleReset = () => {
    setSelectedValues([]);
  };

  const handleApplyFilter = () => {
    onFilterChange(columnId, selectedValues);
    setFilterOpened(false);
  };

  const handleCancel = () => {
    setSelectedValues(activeFilterValues);
    setFilterOpened(false);
  };

  const handleClearFilter = () => {
    setSelectedValues([]);
    onFilterChange(columnId, []);
    setFilterOpened(false);
  };

  const allSelected = useMemo(
    () =>
      options.length > 0 &&
      options.every((opt) => selectedValues.includes(opt.value)),
    [selectedValues, options],
  );

  if (!options || options.length === 0) {
    return null;
  }

  return (
    <Popover
      opened={filterOpened}
      onChange={setFilterOpened}
      onClose={handleCancel}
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
          <Flex gap={12}>
            {/* <Box onClick={handleSelectAll} style={{ cursor: 'pointer' }}>
              <Text
                size="s"
                style={{
                  color: 'var(--mantine-color-ink-9)',
                  textDecoration: 'none',
                  userSelect: 'none',
                }}
              >
                Выбрать всё
              </Text>
            </Box> */}
            <Box onClick={handleReset} style={{ cursor: 'pointer' }}>
              <Text
                size="s"
                style={{
                  color: 'var(--mantine-color-ink-9)',
                  textDecoration: 'none',
                  userSelect: 'none',
                }}
              >
                Сбросить
              </Text>
            </Box>
          </Flex>
          <ScrollArea h={200}>
            <Stack gap={8}>
              {options.map((option) => {
                const isChecked = selectedValues.includes(option.value);
                return (
                  <Checkbox
                    key={option.value}
                    label={option.label}
                    checked={isChecked}
                    onChange={(event) => {
                      handleToggleValue(option.value);
                    }}
                  />
                );
              })}
            </Stack>
          </ScrollArea>
          <Flex gap={8} justify="flex-end">
            <Button size="sm" kind="secondary" onClick={handleCancel}>
              Отменить
            </Button>
            {hasActiveFilter && (
              <Button size="sm" kind="secondary" onClick={handleClearFilter}>
                Сбросить
              </Button>
            )}
            <Button size="sm" onClick={handleApplyFilter}>
              Ок
            </Button>
          </Flex>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );
};
