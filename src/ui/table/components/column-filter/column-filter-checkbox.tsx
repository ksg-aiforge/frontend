import React, { useState } from 'react';
import { Box, Flex, Popover, Stack } from '@mantine/core';
import { IconFilter } from '@tabler/icons-react';
import { Button } from '../../../button';
import { Checkbox } from '../../../checkbox';

export interface ColumnFilterCheckboxProps {
  columnId: string;
  hasActiveFilter: boolean;
  activeFilterValues: string[];
  onFilterChange: (columnId: string, values: string[]) => void;
}

export const ColumnFilterCheckbox: React.FC<ColumnFilterCheckboxProps> = ({
  columnId,
  hasActiveFilter,
  activeFilterValues,
  onFilterChange,
}) => {
  const [filterOpened, setFilterOpened] = useState(false);
  const [selectedAll, setSelectedAll] = useState(
    activeFilterValues.includes('true'),
  );
  const [unselectedAll, setUnselectedAll] = useState(
    activeFilterValues.includes('false'),
  );

  const handleApplyFilter = () => {
    const values: string[] = [];
    if (selectedAll) values.push('true');
    if (unselectedAll) values.push('false');

    onFilterChange(columnId, values);
    setFilterOpened(false);
  };

  const handleClearFilter = () => {
    setSelectedAll(false);
    setUnselectedAll(false);
    onFilterChange(columnId, []);
    setFilterOpened(false);
  };

  const closeFilter = () => {
    setSelectedAll(activeFilterValues.includes('true'));
    setUnselectedAll(activeFilterValues.includes('false'));
    setFilterOpened(false);
  };

  const handleSelectedChange = (checked: boolean) => {
    setSelectedAll(checked);
  };

  const handleUnselectedChange = (checked: boolean) => {
    setUnselectedAll(checked);
  };

  return (
    <Popover
      opened={filterOpened}
      onChange={setFilterOpened}
      onClose={closeFilter}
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
          <Checkbox
            label="Все выбранные"
            checked={selectedAll}
            onChange={(event) =>
              handleSelectedChange(event.currentTarget.checked)
            }
          />
          <Checkbox
            label="Все невыбранные"
            checked={unselectedAll}
            onChange={(event) =>
              handleUnselectedChange(event.currentTarget.checked)
            }
          />

          <Flex gap={8} justify="flex-end">
            <Button size="sm" kind="secondary" onClick={closeFilter}>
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
