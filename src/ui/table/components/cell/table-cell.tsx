import { FC, useCallback, memo, useMemo } from 'react';
import { ColumnDataType, ColumnInputType, ICatalogMetaData } from '../../../dto';
import { Cell } from './cell';
import { useTableContext } from '../../context/table-context';
import { Cell as CellType, Row } from '@tanstack/react-table';
import { ActionsCell } from './actions-cell';
import { useCalculated } from './use-calculated';
import { useKeyboardControl } from './use-keyboard-control';
import { useSelectedCellsSetter } from './use-selected-cells-setter';
import { v4 as uuidv4 } from '../../../utils/uuid';

export type TableCellProps = {
  cell: CellType<any, unknown>;
  index: number;
  row: Row<any>;
  setAutocompleteRef?: React.Dispatch<
    React.SetStateAction<HTMLDivElement | null>
  >;
};

export const TableCell: FC<TableCellProps> = memo(
  ({ cell, index, row, setAutocompleteRef }) => {
    const {
      columns,
      mode,
      errors,
      selectedCells,
      setSelectedCells,
      editingCell,
      updateEditingCell,
      onUpdateItem,
      onBlur,
      onSelect,
      pinFirstColumn,
      table,
      allCells,
      onAddClick,
      onDelete,
      onDuplicate,
      onInsert,
      tableScale,
      setLocalRowId,
      setLastCreatedRowId,
      lastCreatedRowId,
      localRowId,
      onCreateItem,
      autoAddNewRow,
      onAddRule,
      onCopyRule,
      onDeleteRule,
      editedCellIds,
    } = useTableContext();
    const selectedCellsSetter = useSelectedCellsSetter();

    const { editable, calculated, match, postfix, blocked, prefix } =
      useCalculated(cell, row);

    const handleCellUpdate = useCallback(
      (id: string, value: any) => {
        const newId =
          lastCreatedRowId && localRowId
            ? id.replace(localRowId, lastCreatedRowId)
            : id;
        const cell = allCells.find((c) => c.id === newId);
        const row = cell?.row;
        const column = columns.find((c) => cell?.column.id === c.id);

        if (!column || !cell || !row) {
          return;
        }

        const cellData = row.original.value?.find(
          ({ meta }: any) => meta.columnId === column.id,
        );

        // if (cellData?.value === value && !(lastCreatedRowId && localRowId)) {
        //   return;
        // }

        const meta = {
          ...(cellData?.meta as unknown as ICatalogMetaData),
          columnId: column.id,
          rowId: row.original.meta.id,
          pureValue: Number(value),
        };

        let cellValue = value;

        if (column?.data_type === ColumnDataType.ENUM) {
          meta.label =
            column?.options?.find((option) => value === option.value)?.label ||
            value;

          if (column.input_type !== ColumnInputType.SELECT) {
            meta.id = column?.options?.find((option) => option.value === value)
              ?.value;
          }
        }

        if (column?.data_type === ColumnDataType.FLOAT) {
          cellValue =
            Number(
              Math.min(
                Number(cellValue.replace(',', '.')),
                column?.max || Infinity,
              ).toFixed(column.fractionDigits || 0),
            ) || undefined;
        }

        const updatedItem = {
          meta,
          value: cellValue,
        };

        // if cell in local row then create row, else edit cell by default
        if (lastCreatedRowId && localRowId) {
          onCreateItem?.(
            {
              ...updatedItem,
              meta: {
                ...updatedItem.meta,
                title: value,
                id: localRowId,
                previousId: lastCreatedRowId,
              },
            } as any,
            cell,
          );
          const addedId = uuidv4();
          updateEditingCell(`${addedId}_title`, true);
          setSelectedCells([`${addedId}_title`]);
          setLocalRowId(addedId);
          setLastCreatedRowId(localRowId);
        } else if (meta?.id) {
          onUpdateItem?.(updatedItem, cell);
        } else {
          onCreateItem?.(
            { ...updatedItem, meta: { ...updatedItem.meta, id: uuidv4() } },
            cell,
          );
        }

        if (lastCreatedRowId && !localRowId && autoAddNewRow) {
          const localId = uuidv4();
          setLocalRowId(localId);
          updateEditingCell(`${localId}_title`, true);
          setSelectedCells([`${localId}_title`]);
        }
      },
      [
        lastCreatedRowId,
        localRowId,
        allCells,
        columns,
        onUpdateItem,
        autoAddNewRow,
        onCreateItem,
        updateEditingCell,
        setSelectedCells,
        setLocalRowId,
        setLastCreatedRowId,
      ],
    );

    const enterEditMode = useCallback(
      (id: string) => {
        if (['standard', 'tableField'].includes(mode)) {
          updateEditingCell(id);
        }
      },
      [mode, updateEditingCell],
    );

    const keyboardEvents = useKeyboardControl(
      cell,
      row,
      handleCellUpdate,
      enterEditMode,
    );

    const keyboardHandlers = useMemo(
      () => ({
        onTabClick: keyboardEvents.handleTabClick,
        onArrowRightClick: keyboardEvents.handleArrowRightClick,
        onArrowLeftClick: keyboardEvents.handleArrowLeftClick,
        onArrowDownClick: keyboardEvents.handleArrowDownClick,
        onArrowUpClick: keyboardEvents.handleArrowUpClick,
        onEscapeClick: keyboardEvents.handleEscapeClick,
        onBackspaceClick: keyboardEvents.handleBackspaceClick,
        onDelClick: keyboardEvents.handleDelClick,
        onEnterClick: keyboardEvents.handleEnterClick,
      }),
      [keyboardEvents],
    );

    const handleSelect = useCallback(
      (id: string, metaKey?: boolean, shiftKey?: boolean) => {
        if (['standard', 'tableField'].includes(mode)) {
          onSelect?.(id);

          setSelectedCells(selectedCellsSetter(id, metaKey, shiftKey));
          updateEditingCell(null);
        }
      },
      [
        mode,
        onSelect,
        selectedCellsSetter,
        setSelectedCells,
        updateEditingCell,
      ],
    );

    const handleEdit = useCallback(
      (id: string) => {
        return editable && !blocked && enterEditMode(id);
      },
      [editable, blocked, enterEditMode],
    );

    const selected = useMemo(
      () => selectedCells?.includes(cell.id),
      [selectedCells, cell.id],
    );

    const editing = useMemo(
      () => editingCell === cell.id,
      [editingCell, cell.id],
    );

    const edited = useMemo(
      () => Boolean(editedCellIds?.has(cell.id)),
      [editedCellIds, cell.id],
    );

    const selectedKeyboardHandlers = useMemo(() => {
      return selected ? keyboardHandlers : {};
    }, [selected, keyboardHandlers]);

    if (cell.column.id === 'actions') return <ActionsCell row={row} />;

    return (
      <Cell
        index={index}
        key={cell.id}
        mode={mode}
        error={errors?.[cell.id]}
        onSelect={handleSelect}
        autocompletePortalRef={setAutocompleteRef}
        onEdit={handleEdit}
        onUpdate={handleCellUpdate}
        selected={selected}
        editing={editing}
        edited={edited}
        calculated={calculated}
        match={match}
        postfix={postfix}
        prefix={prefix}
        pinFirstColumn={pinFirstColumn && index === 0}
        blocked={blocked}
        onBlur={onBlur}
        tableScale={tableScale}
        onAddRule={onAddRule}
        onCopyRule={onCopyRule}
        onDeleteRule={onDeleteRule}
        onClearSelection={() => {
          if (selectedCells && selectedCells.length > 0) {
            setSelectedCells([]);
          }
        }}
        {...cell}
        {...selectedKeyboardHandlers}
      />
    );
  },
);
