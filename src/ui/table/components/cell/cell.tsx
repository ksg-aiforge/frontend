import React, {
  ChangeEvent,
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Box, Flex } from '@mantine/core';
import { Table as MantineTable } from '@mantine/core';
import { Cell as CellType, flexRender } from '@tanstack/react-table';
import { RequestTypeRuleData, TableModes, TableScale } from '../../table.types';
import { IconChevronDown, IconLock, IconX } from '@tabler/icons-react';
import classes from './cell.module.css';
import { ClientCell, DeadlineCell, PriorityCell } from './deadline-priority-cells';
import cx from 'clsx';
import { ColumnDataType, ColumnInputType, ICatalogData } from '../../../dto';
import {
  AutocompleteCell,
  BadgeCell,
  CheckboxCell,
  DropzoneCell,
  InputCell,
  SelectCell,
  RangeCell,
  ComplianceCell,
  MultiselectCell,
  StatusCell,
} from './edit-cells';
import { HoverCard } from '../../../hover-card';
import { Tooltip } from '../../../tooltip';
import { Text } from '../../../text';
import { TextAreaCell } from './edit-cells/text-area-cell';
import { ExtendedFile } from '../../../dropzone';
import { useTranslation } from '../../../utils/i18n';
import { TextSize } from '../../../theme-provider/theme';
import { SelectSize } from '../../../select';
import {
  CELL_ICON_HEIGHT_MAP,
  CELL_INPUT_SIZE_MAP,
  CELL_SELECT_SIZE_MAP,
  CELL_TEXTAREA_SIZE_MAP,
  CELL_TEXT_SIZE_MAP,
  resolveCellVariant,
} from '../../helpers';
import { InputSize } from '../../../input';
import { TextAreaSize } from '../../../text-area';
import { useTableContext } from '../../context/table-context';

export interface CellProps extends CellType<any, unknown> {
  onArrowUpClick?: (id: string) => void;
  onArrowDownClick?: (id: string) => void;
  onArrowLeftClick?: (id: string) => void;
  onArrowRightClick?: (id: string) => void;
  onEscapeClick?: (id: string) => void;
  onTabClick?: (id: string) => void;
  onEnterClick?: (id: string) => void;
  onDelClick?: (id: string) => void;
  onBackspaceClick?: (id: string) => void;
  onSelect: (id: string, metaKey?: boolean, shiftKey?: boolean) => void;
  onEdit: (id: string) => void;
  onUpdate?: (
    id: string,
    value: string | null | boolean | Record<string, string>,
  ) => void;
  onBlur?: (cell?: CellType<any, unknown>) => void;
  mode: TableModes;
  selected?: boolean;
  editing?: boolean;
  edited?: boolean;
  index?: number;
  error?: string;
  calculated?: boolean;
  match?: string;
  postfix?: string;
  prefix?: string;
  onContextMenu?: React.MouseEventHandler<HTMLTableDataCellElement>;
  pinFirstColumn?: boolean;
  autocompletePortalRef: any;
  blocked?: boolean;
  tableScale: TableScale;
  // Multiselect cell callbacks
  onAddRule?: (rule: RequestTypeRuleData) => void;
  onCopyRule?: (rule: RequestTypeRuleData, requestType: string) => void;
  onDeleteRule?: (rule: RequestTypeRuleData, requestType: string) => void;
  onClearSelection?: () => void;
}

export const Cell: React.FC<CellProps> = memo(
  ({
    mode,
    id,
    onEdit,
    onSelect,
    onTabClick,
    onEnterClick,
    onEscapeClick,
    onArrowUpClick,
    onArrowDownClick,
    onArrowLeftClick,
    onArrowRightClick,
    onDelClick,
    onBackspaceClick,
    onUpdate,
    onBlur,
    selected,
    editing,
    edited,
    row,
    index,
    error,
    calculated,
    match,
    onContextMenu,
    postfix,
    prefix,
    pinFirstColumn,
    autocompletePortalRef,
    blocked,
    tableScale,
    onAddRule,
    onCopyRule,
    onDeleteRule,
    onClearSelection,
    ...props
  }) => {
    const { t } = useTranslation('table-filters');
    const { cellBorders } = useTableContext();
    const inputRef = useRef<HTMLInputElement>(null);
    const [value, setValue] = useState<any>(props.getValue());

    useEffect(() => {
      props.getValue() !== value && setValue(props.getValue());
    }, [props.getValue()]);

    const handleChange = (
      e: ChangeEvent<HTMLInputElement | HTMLSelectElement>,
    ) => {
      e.preventDefault();
      e.stopPropagation();
      const v = String(e.target.value);
      validateAndSetValue(v);
    };

    const validateAndSetValue = useCallback(
      (v: string) => {
        const re = new RegExp(match || '');
        if (re.test(v)) {
          setValue(v);
        }
      },
      [match],
    );

    const cell = props.getContext().cell;

    const currentCell = row.original.value.find(
      (cell: any) => cell?.meta?.columnId === props.getContext().column?.id,
    );

    const { columnDef } = props.column as any;
    const { input_type, data_type, editable } = columnDef;
    const isSelect = input_type === ColumnInputType.SELECT && !calculated;
    const isAutocomplete =
      input_type === ColumnInputType.AUTOCOMPLETE && !calculated;
    const isTextArea = input_type === ColumnInputType.TEXTAREA && !calculated;
    const isDropzone = input_type === ColumnInputType.DROPZONE && !calculated;
    const isCheckbox = input_type === ColumnInputType.CHECKBOX && !calculated;
    const isRange = input_type === ColumnInputType.RANGE && !calculated;
    const isCompliance =
      input_type === ColumnInputType.COMPLIANCE && !calculated;
    const isMultiselect =
      input_type === ColumnInputType.MULTISELECT && !calculated;
    const isFloat = data_type === ColumnDataType.FLOAT;
    const isBadge = data_type === ColumnDataType.BADGE;
    const isStatus = data_type === ColumnDataType.STATUS;
    // Вид ячейки для списковых таблиц (спека 2026-09-16 §8.5): смотрит на тип
    // колонки, цвет из BFF и наличие ссылки у строки (row.tsx кладёт её же в
    // meta.href). Первая колонка данных — index в getVisibleCells().
    const rowHasHref = !!(row?.original as any)?.meta?.href;
    const isFirstDataColumn = index === 0;
    const isLastDataColumn =
      typeof index === 'number' && index === row.getVisibleCells().length - 1;
    const cellVariant = resolveCellVariant(columnDef, {
      rowHasHref,
      isFirstDataColumn,
    });
    const isPlainCell =
      !isDropzone &&
      !isSelect &&
      !isCheckbox &&
      !isRange &&
      !isCompliance &&
      !isMultiselect &&
      !isBadge &&
      !isStatus;

    const onKeyDown = useCallback(
      (e: KeyboardEvent) => {
        if (isRange || isCompliance || isMultiselect || isBadge || isStatus) {
          return;
        }
        // Для чекбоксов пробел должен переключать состояние
        if (isCheckbox && e.key === ' ' && !editing) {
          e.preventDefault(); // Предотвращаем скроллинг страницы
          setValue(!props.getValue());
          onUpdate?.(id, !props.getValue());
          return;
        }

        if (e.code === 'KeyV' && (e.ctrlKey || e.metaKey)) {
          return;
        }
        if (e.code === 'KeyC' && (e.ctrlKey || e.metaKey)) {
          return;
        }
        switch (e.key) {
          case 'Tab':
            e.preventDefault();
            onTabClick?.(id);
            break;
          case 'Enter':
            if (e.shiftKey || e.ctrlKey || e.metaKey) {
              break;
            }
            e.preventDefault();
            onEnterClick?.(id);
            onBlur?.(cell);
            break;
          case 'Escape':
            e.preventDefault();
            setValue(props.getValue());
            onEscapeClick?.(id);
            onBlur?.(cell);
            break;
          case 'ArrowUp':
            if (!editing) {
              e.preventDefault();
              onArrowUpClick?.(id);
            }
            break;
          case 'ArrowDown':
            if (!editing) {
              e.preventDefault();
              onArrowDownClick?.(id);
            }
            break;
          case 'ArrowLeft':
            if (!editing) {
              e.preventDefault();
              onArrowLeftClick?.(id);
            }
            break;
          case 'ArrowRight':
            if (!editing) {
              e.preventDefault();
              onArrowRightClick?.(id);
            }
            break;
          case 'Backspace':
            if (!editing) {
              e.preventDefault();
              if (onBackspaceClick) {
                onBackspaceClick(id);
              }
            }
            break;
          case 'Delete':
            onDelClick?.(id);
            break;
          default:
            if (!editing) {
              e.stopPropagation();
              if (e.key.length === 1) {
                e.preventDefault();
                onEdit?.(id);
                validateAndSetValue(e.key);
              }
            }
        }
      },
      [
        onTabClick,
        id,
        onEnterClick,
        onEscapeClick,
        editing,
        onDelClick,
        onArrowUpClick,
        onArrowDownClick,
        onArrowLeftClick,
        onArrowRightClick,
        onBackspaceClick,
        onEdit,
        validateAndSetValue,
        isCheckbox,
        isBadge,
        isStatus,
      ],
    );

    const onPaste = useCallback(
      (e: ClipboardEvent) => {
        if (editing) return;
        e.preventDefault();
        const clipboardData = e.clipboardData?.getData('text');
        if (clipboardData) {
          onEdit?.(id);
          if (isRange) {
            try {
              const parsed = JSON.parse(clipboardData);
              if (typeof parsed === 'object' && parsed !== null) {
                setValue(parsed);
                if (selected) {
                  onUpdate?.(id, parsed);
                }
                return;
              }
            } catch {
              // не JSON — вставляем как текст в min
            }
            setValue({ min: clipboardData.trim() });
          } else {
            validateAndSetValue(clipboardData);
          }
        }
      },
      [editing, selected, onEdit, id, validateAndSetValue, isRange, onUpdate],
    );

    const onCopy = useCallback(
      (e: ClipboardEvent) => {
        const cellValue = value;

        if (cellValue && e.clipboardData && !editing) {
          e.preventDefault();
          e.clipboardData.setData(
            'text/plain',
            isRange ? JSON.stringify(cellValue) : String(cellValue),
          );
        }
      },
      [editing, props, isRange, value],
    );

    useEffect(() => {
      if (selected) {
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('paste', onPaste);
        window.addEventListener('copy', onCopy);
      }

      return () => {
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('paste', onPaste);
        window.removeEventListener('copy', onCopy);
      };
    }, [selected, onKeyDown, onPaste, onCopy, props.getValue()]);

    useEffect(() => {
      if (!editing && value !== props.getValue()) {
        const updatedValue = isFloat
          ? Number(value.replace(',', '.'))
            ? value
            : ''
          : value;
        //TODO: needs because of onEnter function isn't have option value, think about that after release
        if (isAutocomplete) {
          const option = columnDef.options?.find(
            ({ label }: any) =>
              label?.toLowerCase() === updatedValue?.toLowerCase(),
          );
          onUpdate?.(id, (option?.value || updatedValue) as string);
          setValue(option?.label || updatedValue);
        } else {
          onUpdate?.(id, updatedValue as string);
          setValue(updatedValue);
        }
      }
    }, [editing]);

    if (currentCell?.meta?.hidden) {
      return <MantineTable.Td>{null}</MantineTable.Td>;
    }

    return (
      <MantineTable.Td
        tabIndex={0}
        onClick={(e: React.MouseEvent) => {
          if (
            editing ||
            isSelect ||
            blocked ||
            !editable ||
            isBadge ||
            isStatus ||
            isCheckbox
          )
            return;

          e.preventDefault();
          onSelect(id, e.metaKey, e.shiftKey);
          if (e.detail === 2) {
            onEdit(id);
          }
        }}
        onMouseDown={(e: React.MouseEvent) => {
          if (
            editing ||
            isSelect ||
            isRange ||
            isCheckbox ||
            isCompliance ||
            isMultiselect ||
            isBadge ||
            isStatus ||
            blocked
          )
            return;

          if (e.shiftKey) {
            const selection = window.getSelection();
            if (selection) {
              selection.removeAllRanges();
            }
          }
        }}
        style={{
          // Цвет из BFF значим только для текстового вида — number/mono/
          // secondary/date теперь красит вариант (спека §8.5).
          ...(columnDef?.color && cellVariant === 'text'
            ? { color: `var(--mantine-color-${columnDef?.color})` }
            : {}),
        }}
        data-variant={isPlainCell ? cellVariant : undefined}
        className={cx(classes.cell, classes[tableScale], {
          [classes.textareaCell]: isTextArea,
          [classes.selectedCell]: selected,
          [classes.standardCell]:
            ['standard', 'tableField'].includes(mode) &&
            !selected &&
            editable &&
            !isCheckbox,
          [classes.errorCell]: error,
          [classes.editingCell]: editing,
          [classes.editedCell]: edited,
          [classes.selectCell]: isSelect,
          [classes.multiselectCell]: isMultiselect,
          [classes.checkboxCell]: isCheckbox,
          [classes.cellBlocked]:
            blocked || columnDef.id === 'actions' || isBadge || isStatus,
          [classes.emptyCell]: !props.getValue() && !calculated,
          [classes.pin]: pinFirstColumn,
          [classes.borderedCell]: cellBorders,
          [classes.firstDataCell]: isFirstDataColumn,
          [classes.lastDataCell]: isLastDataColumn,
        })}
        onContextMenu={onContextMenu}
      >
        {/* I'm using that label for sorting debug */}
        {/* {currentCell?.meta?.columnId === 'title' && (
            <div
              style={{
                position: 'absolute',
                fontSize: 11,
                top: 0,
                left: 0,
                padding: '2px 4px',
                background: 'yellow',
                borderRadius: '2px',
                fontWeight: 'bold',
              }}
            >
              {currentCell?.meta?.sortIndex || 0}: {currentCell?.meta?.id}
            </div>
          )} */}
        {isDropzone && (
          <DropzoneCell
            ref={inputRef as any}
            onChange={(val) => {
              setValue(val);
            }}
            onDrop={(files) => {
              onUpdate?.(id, files as any);
            }}
            onClear={() => onUpdate?.(id, null as any)}
            defaultFile={props.getValue() as ExtendedFile}
          />
        )}
        {isCheckbox && (
          <CheckboxCell
            checked={value}
            onChange={({ target }) => {
              setValue(target.checked);

              onUpdate?.(id, target.checked);
            }}
            editable={!currentCell?.meta?.disabled && editable}
          />
        )}
        {isSelect && (
          <SelectCell
            ref={inputRef}
            data={columnDef.options}
            value={currentCell?.value?.toString() as string}
            onOptionSubmit={(val) => {
              setValue(val);
              onUpdate?.(id, (Number(val) || val) as string);
            }}
            size={CELL_SELECT_SIZE_MAP[tableScale] as SelectSize}
            onDropdownClose={() => onSelect('')}
            onDropdownOpen={() => onSelect(id)}
          />
        )}
        {isRange && (
          <RangeCell
            ref={inputRef}
            value={value as any}
            onChange={(val) => {
              setValue(val);
              onUpdate?.(id, val);
            }}
            onEnterClick={onEnterClick}
            onClearSelection={onClearSelection}
            id={id}
          />
        )}
        {isCompliance && (
          <ComplianceCell
            value={currentCell?.value as any}
            onChange={(val) => {
              setValue(val);
              onUpdate?.(id, val as any);
            }}
            id={id}
            onClearSelection={onClearSelection}
          />
        )}
        {isMultiselect && (
          <MultiselectCell
            value={(currentCell?.value as any) || []}
            meta={currentCell?.meta as any}
            options={columnDef.options as any}
            onChange={(val: any) => {
              setValue(val);
              onUpdate?.(id, val as any);
            }}
            id={id}
            onAddRule={onAddRule}
            onCopyRule={onCopyRule}
            onDeleteRule={onDeleteRule}
          />
        )}
        {isBadge && <BadgeCell value={props.getValue() as string[]} />}
        {isStatus && (
          <StatusCell
            status={(row.original as ICatalogData)?.meta?.specification?.status}
            error={(row.original as ICatalogData)?.meta?.specification?.error}
          />
        )}
        {isPlainCell && (
            <Text
              component="div"
              size={CELL_TEXT_SIZE_MAP[tableScale] as TextSize}
              style={{
                // number/mono берут начертание из cell.module.css
                // (см. `.cell[data-variant='number'] :where(...)`) — здесь для
                // них инлайновый fontWeight не ставим, чтобы не перебить его же.
                fontWeight: calculated
                  ? 600
                  : cellVariant === 'text' || cellVariant === 'secondary'
                    ? 400
                    : undefined,
              }}
            >
              <Flex
                pl={
                  props.getContext().table.getCanSomeRowsExpand() && index === 0
                    ? `${row.depth * 24 + 26}px`
                    : '0'
                }
                gap={8}
                align="flex-start"
                justify={columnDef.alignRight ? 'end' : 'start'}
              >
                {row.getCanExpand() && index === 0 && (
                  <Flex
                    style={{
                      marginLeft: '-26px',
                      position: 'absolute',
                    }}
                  >
                    <IconChevronDown
                      onClick={row.getToggleExpandedHandler()}
                      stroke={1}
                      size={CELL_ICON_HEIGHT_MAP[tableScale]}
                      style={{
                        cursor: 'pointer',
                        transform: `rotate(${
                          row.getIsExpanded() ? '0deg' : '-90deg'
                        })`,
                        transition: 'transform .3s',
                      }}
                    />
                  </Flex>
                )}
                {/* alignSelf: center — иконка по вертикальному центру строки
                    текста (фиксированная высота бокса опускала её ниже);
                    lineHeight: 0 гасит baseline-зазор инлайнового SVG. */}
                {currentCell?.meta?.icon &&
                  (currentCell?.meta?.iconTooltip ? (
                    <Tooltip label={currentCell.meta.iconTooltip}>
                      <Flex
                        style={{ alignSelf: 'center', lineHeight: 0 }}
                        align="center"
                        dangerouslySetInnerHTML={{
                          __html: currentCell?.meta?.icon,
                        }}
                      ></Flex>
                    </Tooltip>
                  ) : (
                    <Flex
                      style={{ alignSelf: 'center', lineHeight: 0 }}
                      align="center"
                      dangerouslySetInnerHTML={{
                        __html: currentCell?.meta?.icon,
                      }}
                    ></Flex>
                  ))}
                {editing ? (
                  <Box style={{ position: 'relative', width: '100%' }}>
                    {isAutocomplete && (
                      <AutocompleteCell
                        ref={inputRef}
                        data={columnDef.options}
                        value={value as string}
                        onChange={(val) => {
                          setValue(val);
                        }}
                        onOptionSubmit={(value, option) => {
                          setValue(option.label);
                          onUpdate?.(id, value as string);
                        }}
                        portalRef={autocompletePortalRef}
                        clearable
                        onClear={() => {
                          if (inputRef.current) {
                            setValue('');
                            inputRef.current.focus();
                          }
                        }}
                      />
                    )}
                    {isTextArea && (
                      <TextAreaCell
                        ref={inputRef as any}
                        value={value as string}
                        onChange={(val) => {
                          setValue(val);
                        }}
                        size={
                          CELL_TEXTAREA_SIZE_MAP[tableScale] as TextAreaSize
                        }
                        portalRef={autocompletePortalRef}
                        clearable
                      />
                    )}
                    {!isTextArea && !isAutocomplete && (
                      <>
                        <InputCell
                          ref={inputRef}
                          size={CELL_INPUT_SIZE_MAP[tableScale] as InputSize}
                          value={value || ''}
                          onChange={handleChange}
                        />
                        {value && (
                          <Box
                            component={IconX}
                            width={20}
                            stroke={1.5}
                            onClick={(e: React.MouseEvent) => {
                              e.stopPropagation();

                              if (inputRef.current) {
                                setValue('');
                                inputRef.current.focus();
                              }
                            }}
                            className={classes.cellEditCross}
                          />
                        )}
                      </>
                    )}
                  </Box>
                ) : isFloat ? (
                  <>
                    {blocked && (
                      <Box
                        component={IconLock}
                        width={20}
                        height={20}
                        stroke={1.5}
                        className={classes.cellBlockedLock}
                      />
                    )}
                    {props.getValue() ||
                    columnDef.id === 'actions' ||
                    calculated ? (
                      <>
                        {prefix}
                        {currentCell?.meta?.i18n
                          ? t(cell.getValue() as string)
                          : (flexRender(
                              columnDef.cell,
                              props.getContext(),
                            ) as string)}
                        {postfix}
                      </>
                    ) : (
                      '—'
                    )}
                  </>
                ) : cellVariant === 'deadline' && props.getValue() ? (
                  <DeadlineCell value={String(props.getValue())} />
                ) : cellVariant === 'client' && props.getValue() ? (
                  <ClientCell
                    name={String(props.getValue())}
                    code={
                      row.original.value.find(
                        (v: any) => v?.meta?.columnId === 'partnerId',
                      )?.value
                    }
                  />
                ) : cellVariant === 'priority' && props.getValue() ? (
                  <PriorityCell value={String(props.getValue())} />
                ) : cellVariant === 'date' && props.getValue() ? (
                  // Спека §8.5: время и дата — две строки, разбор по ", " уже
                  // готовой строки из formatDateFromSeconds ("HH:mm, DD.MM.YYYY").
                  (() => {
                    const [cellTime, cellDay] = String(
                      props.getValue(),
                    ).split(', ');
                    return (
                      <span className={classes.dateCell}>
                        <span className={classes.dateTime}>{cellTime}</span>
                        {cellDay && (
                          <span className={classes.dateDay}>{cellDay}</span>
                        )}
                      </span>
                    );
                  })()
                ) : (
                  <span
                    style={{
                      display: 'block',
                      width: '100%',
                      whiteSpace: currentCell?.meta?.wrap ? 'normal' : 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <HoverCard
                      target={
                        <div
                          style={{
                            whiteSpace: currentCell?.meta?.wrap
                              ? 'normal'
                              : 'nowrap',
                            overflowWrap: currentCell?.meta?.wrap
                              ? 'break-word'
                              : 'normal',
                            overflow: currentCell?.meta?.maxHeight
                              ? 'auto'
                              : 'hidden',
                            textOverflow: 'ellipsis',
                            userSelect: 'text',
                            WebkitUserSelect: 'text',
                            maxHeight: currentCell?.meta?.maxHeight
                              ? `${currentCell?.meta?.maxHeight}px`
                              : 'unset',
                            width: '100%',
                          }}
                        >
                          <span
                            style={{
                              whiteSpace: currentCell?.meta?.wrap
                                ? 'break-spaces'
                                : 'nowrap',
                            }}
                          >
                            {props.getValue() ||
                            columnDef.id === 'actions' ||
                            calculated ? (
                              <>
                                {prefix}
                                {currentCell?.meta?.i18n
                                  ? t(cell.getValue() as string)
                                  : (flexRender(
                                      columnDef.cell,
                                      props.getContext(),
                                    ) as string)}
                                {postfix}
                              </>
                            ) : (
                              '—'
                            )}
                          </span>
                        </div>
                      }
                      text={
                        <Flex onClick={(e) => e.stopPropagation()}>
                          {prefix}
                          {currentCell?.meta?.i18n
                            ? t(cell.getValue() as string)
                            : (flexRender(
                                columnDef.cell,
                                props.getContext(),
                              ) as string)}
                          {postfix}
                        </Flex>
                      }
                    />
                    {blocked && (
                      <Box
                        component={IconLock}
                        width={20}
                        height={20}
                        stroke={1.5}
                        className={classes.cellBlockedLock}
                      />
                    )}
                  </span>
                )}
              </Flex>
            </Text>
          )}
      </MantineTable.Td>
    );
  },
);
