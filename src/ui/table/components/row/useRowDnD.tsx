import { ICatalogData } from '../../../dto';
import { Row } from '@tanstack/react-table';
import React, { useRef, useState } from 'react';
import { useDrag, useDragDropManager, useDrop } from 'react-dnd';

//TODO: fix any
export const useRowDnD = (
  row: any,
  reorderRow: any,
  dndMode: 'tree' | 'flat' = 'tree',
) => {
  const boundingBox: any = useRef(null);
  const [rowRef, setRowRef] = useState<HTMLTableRowElement | null>(null);

  const [{ isDragging }, dragRef, previewRef] = useDrag({
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    previewOptions: {},
    item: () => row,
    type: 'row',
  });

  const dragDropManager = useDragDropManager();
  const monitor = dragDropManager.getMonitor();
  const [{ isOver }, dropRef] = useDrop({
    accept: 'row',
    drop: (draggedRow: Row<ICatalogData>) => {
      const position = isBefore ? 'before' : isAfter ? 'after' : 'inside';

      if (draggedRow.getParentRow()?.id === row.id && position === 'inside') {
        return;
      }

      const getRowPath = (row: Row<ICatalogData>) =>
        [
          ...row.getParentRows().map((r: Row<ICatalogData>) => r.index),
          row.index,
        ].join('.');

      const rowPath = getRowPath(row);
      const draggedRowPath = getRowPath(draggedRow);
      const previousRow = row.getParentRow()?.subRows?.[row.index - 1];

      if (
        row.getIsExpanded() &&
        row.subRows?.length > 0 &&
        position === 'after'
      ) {
        reorderRow(draggedRowPath, `${rowPath}.0`, 'before');
      } else if (
        previousRow?.getIsExpanded() &&
        previousRow?.subRows?.length > 0 &&
        position === 'before'
      ) {
        reorderRow(draggedRowPath, getRowPath(previousRow), 'inside');
      } else {
        reorderRow(draggedRowPath, rowPath, position);
      }
    },
    collect: (monitor) => {
      return {
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
      };
    },
  });

  const [isAfter, setIsAfter] = useState(false);
  const [isBefore, setIsBefore] = useState(false);

  React.useEffect(
    () =>
      monitor.subscribeToOffsetChange(() => {
        const offset = monitor.getClientOffset();

        if (!boundingBox.current || !offset) return;

        const deltaX = offset.x - boundingBox.current.x;
        const deltaY = offset.y - boundingBox.current.y;
        const targetHeight = boundingBox.current.height;

        if (deltaY < -2 || deltaY > targetHeight) {
          setIsAfter(() => false);
          setIsBefore(() => false);
        } else if (dndMode === 'flat') {
          // Плоская таблица: вкладывать некуда, середина строки делится
          // пополам на before/after — зона «inside» не возникает.
          setIsBefore(deltaY <= targetHeight / 2);
          setIsAfter(deltaY > targetHeight / 2);
        } else {
          setIsBefore(deltaY < 10);
          setIsAfter(targetHeight - deltaY < 10);
        }
      }),
    [row.id, monitor, isOver, dndMode],
  );

  function combinedRef(el: any) {
    dropRef(el);
    previewRef(el);
    if (el) {
      setRowRef(el);
      boundingBox.current = el.getBoundingClientRect();
    }
  }

  return {
    combinedRef,
    isOver,
    isAfter,
    isBefore,
    dragRef,
    isDragging,
    dropRef,
    previewRef,
    rowRef,
  };
};
