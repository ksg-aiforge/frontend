import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import { Flex, Box, Stack } from '@mantine/core';
import { IconMathGreater, IconMathLower, IconX } from '@tabler/icons-react';
import classes from './range-cell.module.css';
import { InputCell } from '../InputCell';
import { Text } from '../../../../../text';

type RangeKey = 'min' | 'max' | 'exception';
type RangeValue = { min?: string; max?: string; exception?: string };

const KEYS_ORDER: RangeKey[] = ['min', 'max', 'exception'];

const isEqual = (
  a: RangeValue | undefined,
  b: RangeValue | undefined,
): boolean => {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return (
    (a.min ?? '') === (b.min ?? '') &&
    (a.max ?? '') === (b.max ?? '') &&
    (a.exception ?? '') === (b.exception ?? '')
  );
};
const ICON_PROPS = {
  size: 16,
  stroke: 1.5,
  color: 'var(--mantine-color-dark-2)',
};

export interface RangeCellProps {
  value?: RangeValue;
  onChange?: (value: RangeValue) => void;
  onEnterClick?: (id: string) => void;
  onClearSelection?: () => void;
  id: string;
}

export const RangeCell = React.forwardRef<HTMLInputElement, RangeCellProps>(
  ({ value, onChange, onEnterClick, onClearSelection, id }, ref) => {
    const [editingKey, setEditingKey] = useState<RangeKey>();
    const [selectedInputKey, setSelectedInputKey] = useState<RangeKey | null>(
      null,
    );
    const [localValues, setLocalValues] = useState<RangeValue>(() => ({
      min: value?.min ?? '',
      max: value?.max ?? '',
      exception: value?.exception ?? '',
    }));

    const isFirstRender = useRef(true);
    useEffect(() => {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
      }
      if (value && !isEqual(value, localValues)) {
        setLocalValues(value);
      }
    }, [value]);

    const minInputRef = useRef<HTMLInputElement>(null);
    const maxInputRef = useRef<HTMLInputElement>(null);
    const exceptionInputRef = useRef<HTMLInputElement>(null);

    const getInputRef = (key: RangeKey) => {
      switch (key) {
        case 'min':
          return minInputRef;
        case 'max':
          return maxInputRef;
        case 'exception':
          return exceptionInputRef;
      }
    };

    const focusInput = (key: RangeKey) => {
      setEditingKey(key);
      setSelectedInputKey(key);
      setTimeout(() => {
        getInputRef(key).current?.focus();
      }, 0);
    };

    const handleDoubleClick = (key: RangeKey) => {
      focusInput(key);
    };

    const handleInputChange = (key: RangeKey, newValue: string) => {
      setLocalValues((prev) => ({ ...prev, [key]: newValue }));
    };

    const handleInputBlur = () => {
      onChange?.(localValues);
      setEditingKey(undefined);
    };

    const handleInputClick = (key: RangeKey) => {
      setSelectedInputKey(key);
      onClearSelection?.();
    };

    const handleTextClick = (key: RangeKey) => {
      setSelectedInputKey(key);
      onClearSelection?.();
    };

    // Обработчик копирования для отдельных инпутов
    const handleCopy = useCallback(
      (e: ClipboardEvent) => {
        if (!selectedInputKey) return;

        // Если какой-то инпут в режиме редактирования - используем стандартное поведение браузера
        if (editingKey !== undefined) {
          return;
        }

        const textToCopy = localValues[selectedInputKey] || '';
        if (textToCopy && e.clipboardData) {
          e.preventDefault();
          e.stopPropagation();
          e.clipboardData.setData('text/plain', textToCopy);
        }
      },
      [selectedInputKey, localValues, editingKey],
    );

    // Обработчик вставки для отдельных инпутов
    const handlePaste = useCallback(
      (e: ClipboardEvent) => {
        if (!selectedInputKey) return;

        // Если какой-то инпут в режиме редактирования - используем стандартное поведение браузера
        if (editingKey !== undefined) {
          return;
        }

        const clipboardData = e.clipboardData?.getData('text');
        if (clipboardData) {
          e.preventDefault();
          e.stopPropagation();
          const newValues = {
            ...localValues,
            [selectedInputKey]: clipboardData.trim(),
          };
          setLocalValues(newValues);
          setEditingKey(selectedInputKey);
        }
      },
      [selectedInputKey, localValues, onChange, editingKey],
    );

    // Подписываемся на события copy/paste только когда есть выделенный инпут и ни один не редактируется
    useEffect(() => {
      if (selectedInputKey && editingKey === undefined) {
        window.addEventListener('copy', handleCopy, true);
        window.addEventListener('paste', handlePaste, true);
        return () => {
          window.removeEventListener('copy', handleCopy, true);
          window.removeEventListener('paste', handlePaste, true);
        };
      }
    }, [selectedInputKey, editingKey, handleCopy, handlePaste]);

    useEffect(() => {
      const handleClickOutside = (e: MouseEvent) => {
        const target = e.target as Node;
        const isInsideRangeCell =
          minInputRef.current?.contains(target) ||
          maxInputRef.current?.contains(target) ||
          exceptionInputRef.current?.contains(target);
        if (!isInsideRangeCell && selectedInputKey) {
          setSelectedInputKey(null);
          onClearSelection?.();
        }
      };

      if (selectedInputKey) {
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
          document.removeEventListener('mousedown', handleClickOutside);
        };
      }
    }, [
      selectedInputKey,
      minInputRef.current,
      maxInputRef.current,
      exceptionInputRef.current,
    ]);

    const handleInputKeyDown = (
      e: React.KeyboardEvent<HTMLInputElement>,
      key: RangeKey,
    ) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        onChange?.(localValues);

        const currentIndex = KEYS_ORDER.indexOf(key);
        const nextKey = KEYS_ORDER[currentIndex + 1];

        if (nextKey) {
          focusInput(nextKey);
        } else {
          onEnterClick?.(id);
          setEditingKey(undefined);
          setSelectedInputKey(null);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setEditingKey(undefined);
        setLocalValues({
          min: value?.min ?? '',
          max: value?.max ?? '',
          exception: value?.exception ?? '',
        });
      }
    };

    const rows = [
      {
        icon: <IconMathLower {...ICON_PROPS} />,
        text: String(localValues.min ?? ''),
        key: 'min' as RangeKey,
      },
      {
        icon: <IconMathGreater {...ICON_PROPS} />,
        text: String(localValues.max ?? ''),
        key: 'max' as RangeKey,
      },
      {
        icon: <IconX {...ICON_PROPS} />,
        text: String(localValues.exception ?? ''),
        key: 'exception' as RangeKey,
      },
    ];

    return (
      <Stack gap={8} className={classes.root}>
        {rows.map((row) => (
          <Flex key={row.key} align="center" gap={4} h={20}>
            {row.icon}
            {editingKey === row.key ? (
              <InputCell
                ref={
                  row.key === 'min'
                    ? minInputRef
                    : row.key === 'max'
                      ? maxInputRef
                      : exceptionInputRef
                }
                size="xs"
                value={row.text || ''}
                onChange={(e) => handleInputChange(row.key, e.target.value)}
                onBlur={handleInputBlur}
                onKeyDown={(e) => handleInputKeyDown(e, row.key)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleInputClick(row.key);
                }}
                style={{
                  flex: 1,
                  paddingLeft: 4,
                  maxWidth: 130,
                  outline:
                    selectedInputKey === row.key
                      ? '1px solid var(--mantine-color-ink-9)'
                      : undefined,
                  outlineOffset: 1,
                }}
              />
            ) : (
              <Box
                h={20}
                ref={
                  row.key === 'min'
                    ? minInputRef
                    : row.key === 'max'
                      ? maxInputRef
                      : exceptionInputRef
                }
                className={classes.text}
                style={{
                  cursor: 'pointer',
                  outline:
                    selectedInputKey === row.key
                      ? '1px solid var(--mantine-color-ink-9)'
                      : undefined,
                  outlineOffset: 1,
                  borderRadius: 0,
                  maxWidth: 130,
                  width: '100%',
                }}
                onClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleTextClick(row.key);
                }}
                onDoubleClick={(e: React.MouseEvent) => {
                  e.stopPropagation();
                  handleDoubleClick(row.key);
                }}
              >
                <Text overflowEllipsis={true}>{row.text || '—'}</Text>
              </Box>
            )}
          </Flex>
        ))}
      </Stack>
    );
  },
);
