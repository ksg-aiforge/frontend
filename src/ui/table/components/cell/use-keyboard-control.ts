import { useCallback } from 'react';
import { Row, Cell as CellType } from '@tanstack/react-table';

import { cellDirection, getCellIndex } from '../../helpers';
import { useTableContext } from '../../context/table-context';
import { useCalculated } from './use-calculated';

export const useKeyboardControl = (
  cell: CellType<any, unknown>,
  row: Row<any>,
  onCellUpdate: (id: string, value: any) => void,
  onEnterEdit: (id: string) => void,
) => {
  const {
    setSelectedCells,
    editingCell,
    updateEditingCell,
    allCells,
    lastCreatedRowId,
    table,
  } = useTableContext();
  const { editable, blocked } = useCalculated(cell, row);
  const moveToCell = useCallback(
    (id: string, direction: cellDirection, step?: number) => {
      const visibleCells = allCells.filter(
        (it) => !it.row.getParentRow() || it.row.getIsAllParentsExpanded(),
      );
      const targetCell =
        visibleCells[getCellIndex(id, direction, visibleCells, step)];

      updateEditingCell(null);
      setSelectedCells(targetCell ? [targetCell.id] : []);
    },
    [allCells, updateEditingCell, setSelectedCells],
  );

  const handleTabClick = useCallback(
    (id: string) => moveToCell(id, 'next'),
    [moveToCell],
  );

  const handleArrowRightClick = useCallback(
    (id: string) => {
      if (!editingCell) moveToCell(id, 'next');
    },
    [editingCell, moveToCell],
  );

  const handleArrowLeftClick = useCallback(
    (id: string) => {
      if (!editingCell) moveToCell(id, 'prev');
    },
    [editingCell, moveToCell],
  );

  const handleArrowDownClick = useCallback(
    (id: string) => {
      if (!editingCell) moveToCell(id, 'down', row.getVisibleCells().length);
    },
    [editingCell, moveToCell, row],
  );

  const handleArrowUpClick = useCallback(
    (id: string) => {
      if (!editingCell) moveToCell(id, 'up', row.getAllCells().length);
    },
    [editingCell, moveToCell, row],
  );

  const handleEscapeClick = useCallback(() => {
    updateEditingCell(null);
  }, [updateEditingCell]);

  const handleBackspaceClick = useCallback(
    (id: string) => onCellUpdate(id, ''),
    [onCellUpdate],
  );

  const handleDelClick = useCallback(
    (id: string) => onCellUpdate(id, ''),
    [onCellUpdate],
  );

  const handleEnterClick = useCallback(
    (id: string) => {
      if (editingCell !== id) {
        editable && !blocked && onEnterEdit(id);
        return;
      }

      if (lastCreatedRowId && !row.subRows?.length) {
        updateEditingCell(null, true);
        return;
      }

      updateEditingCell(null);

      moveToCell(id, 'down', row.getVisibleCells().length);
    },
    [
      blocked,
      editable,
      editingCell,
      onEnterEdit,
      moveToCell,
      row,
      updateEditingCell,
    ],
  );

  return {
    moveToCell,
    handleTabClick,
    handleArrowRightClick,
    handleArrowLeftClick,
    handleArrowDownClick,
    handleArrowUpClick,
    handleEscapeClick,
    handleBackspaceClick,
    handleDelClick,
    handleEnterClick,
  };
};
