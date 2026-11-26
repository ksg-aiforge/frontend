import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Box, Flex, Popover, Stack } from '@mantine/core';
import { useVirtualizer } from '@tanstack/react-virtual';
import { IconFilter } from '@tabler/icons-react';
import { Input } from '../../../input';
import { Button } from '../../../button';
import { Text } from '../../../text';
import { TextLink } from '../../../text-link';
import { Checkbox } from '../../../checkbox';
import { IOption } from '../../../dto';

export interface ColumnFilterAutocompleteProps {
  columnId: string;
  hasActiveFilter: boolean;
  activeFilterValues: string[];
  onFilterChange: (columnId: string, values: string[]) => void;
  onFetchFilterValues?: (columnId: string, searchQuery: string) => void;
  currentFilters: string[];
  options?: IOption[];
}

export const ColumnFilterAutocomplete: React.FC<
  ColumnFilterAutocompleteProps
> = ({
  columnId,
  hasActiveFilter,
  activeFilterValues,
  onFilterChange,
  onFetchFilterValues,
  currentFilters,
  options,
}) => {
  const [filterOpened, setFilterOpened] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [allFilterOptions, setAllFilterOptions] = useState<IOption[]>([]); // Все варианты с бэка
  const [isLoading, setIsLoading] = useState(false);
  const [selectedValues, setSelectedValues] = useState<string[]>([]);

  const parentRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const setOptionsWithSelectedOnTop = (opts: IOption[]) => {
    if (filterOpened && activeFilterValues.length > 0) {
      const sorted = [...opts].sort((a, b) => {
        const aSelected = activeFilterValues.includes(a.value);
        const bSelected = activeFilterValues.includes(b.value);
        if (aSelected && !bSelected) return -1;
        if (!aSelected && bSelected) return 1;
        return 0;
      });
      setAllFilterOptions(sorted);
    } else {
      setAllFilterOptions(opts);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if ((!options || options.length === 0) && !currentFilters && filterOpened) {
      fetchAllFilterValues();
    }
  }, [currentFilters, filterOpened, options]);

  useEffect(() => {
    if (filterOpened && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 0);
    } else if (!filterOpened && parentRef.current) {
      parentRef.current.scrollTop = 0;
    }
  }, [filterOpened, inputRef.current]);

  useEffect(() => {
    if (currentFilters && !options) {
      const filterOptions = currentFilters.map((value) => ({
        value,
        label: value || '—',
      }));
      setOptionsWithSelectedOnTop(filterOptions);
    }
  }, [currentFilters, filterOpened, activeFilterValues, options]);

  useEffect(() => {
    if (options && options.length) {
      setOptionsWithSelectedOnTop(options);
    }
  }, [options, filterOpened, activeFilterValues]);

  const fetchAllFilterValues = async () => {
    setIsLoading(true);
    onFetchFilterValues?.(columnId, '');
  };

  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) {
      return allFilterOptions;
    }

    const lowerQuery = searchQuery.toLowerCase();
    return allFilterOptions.filter((option) =>
      option.label.toLowerCase().includes(lowerQuery),
    );
  }, [searchQuery, allFilterOptions]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
  };

  const handleApplyFilter = () => {
    onFilterChange(columnId, selectedValues);
    setFilterOpened(false);
    setSearchQuery('');
  };

  const handleClearFilter = () => {
    setSelectedValues([]);
    onFilterChange(columnId, []);
    setFilterOpened(false);
    setSearchQuery('');
  };

  const handleCancel = () => {
    setSelectedValues(activeFilterValues || []);
    setFilterOpened(false);
    setSearchQuery('');
  };

  const handleSelectAll = () => {
    setSelectedValues(filteredOptions.map((opt) => opt.value));
  };

  const handleDeselectAll = () => {
    setSelectedValues([]);
  };

  const handleCloseDropdown = (opened: boolean) => {
    setFilterOpened(opened);
    if (!opened) {
      setSearchQuery('');
    }
  };

  const rowVirtualizer = useVirtualizer({
    count: filterOpened ? filteredOptions.length : 0,
    getScrollElement: () => (filterOpened ? parentRef.current : null),
    estimateSize: (index) => {
      const option = filteredOptions[index];
      if (option) {
        const estimatedLines = Math.ceil(option.label.length / 50);
        return Math.max(50, estimatedLines * 20 + 16);
      }
      return 50;
    },
    overscan: filterOpened ? 5 : 0,
    measureElement:
      typeof window !== 'undefined' &&
      navigator.userAgent.indexOf('Firefox') === -1
        ? (element) => {
            if (!element) return 50;
            const height = element.getBoundingClientRect().height;
            return height > 0 ? height : 50;
          }
        : undefined,
  });

  return (
    <Popover
      opened={filterOpened}
      onOpen={() => {
        setSelectedValues(activeFilterValues);
      }}
      onChange={handleCloseDropdown}
      position="bottom"
      withArrow
      shadow="md"
      width={320}
    >
      <Popover.Target>
        <Box
          onClick={(e) => {
            e.stopPropagation();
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
            ref={inputRef}
            placeholder="Поиск..."
            value={searchQuery}
            onChange={(value) => handleSearchChange(value)}
            onKeyDown={(e) => {
              e.stopPropagation();
            }}
            size="sm"
          />

          {isLoading ? (
            <Box p={12} style={{ textAlign: 'center' }}>
              Загрузка...
            </Box>
          ) : filteredOptions.length === 0 ? (
            <Box p={12} style={{ textAlign: 'center', color: '#999' }}>
              {allFilterOptions.length === 0
                ? 'Нет данных'
                : 'Ничего не найдено'}
            </Box>
          ) : (
            <>
              <Flex justify="space-between" align="center" px={4}>
                <Text size="s" style={{ color: 'var(--mantine-color-dark-3)' }}>
                  Показано: {filteredOptions.length} из{' '}
                  {allFilterOptions.length}
                </Text>
                <Flex gap={8}>
                  <TextLink onClick={handleSelectAll} size="s">
                    Выбрать все
                  </TextLink>

                  <TextLink onClick={handleDeselectAll} size="s">
                    Сбросить
                  </TextLink>
                </Flex>
              </Flex>

              <Box
                ref={parentRef}
                style={{
                  maxHeight: '300px',
                  overflowY: 'auto',
                  overflowX: 'hidden',
                }}
              >
                <div
                  style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                  }}
                >
                  {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const option = filteredOptions[virtualRow.index];
                    return (
                      <Flex
                        key={`${option.value}-${virtualRow.index}`}
                        data-index={virtualRow.index}
                        ref={rowVirtualizer.measureElement}
                        align="center"
                        gap={8}
                        p={8}
                        style={{
                          cursor: 'pointer',
                          borderRadius: '4px',
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          width: '100%',
                          transform: `translateY(${virtualRow.start}px)`,
                          willChange: 'transform',
                        }}
                      >
                        <Checkbox
                          checked={selectedValues.includes(option.value)}
                          onChange={() => {
                            const isSelected = selectedValues.includes(
                              option.value,
                            );
                            if (isSelected) {
                              setSelectedValues(
                                selectedValues.filter(
                                  (v) => v !== option.value,
                                ),
                              );
                            } else {
                              setSelectedValues([
                                ...selectedValues,
                                option.value,
                              ]);
                            }
                          }}
                          label={option.label}
                        />
                      </Flex>
                    );
                  })}
                </div>
              </Box>
            </>
          )}

          <Flex gap={8} justify="flex-end">
            <Button size="sm" kind="secondary" onClick={handleCancel}>
              Отменить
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
