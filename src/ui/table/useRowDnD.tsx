import React, { useRef, useState } from 'react';
import { useDrag, useDragDropManager, useDrop } from 'react-dnd';

/**
 * Ported from Dealmate `table/components/row/useRowDnD.tsx`; retyped to a generic row
 * (`{ id, index }`) instead of TanStack `Row<ICatalogData>`. The tree mode ("inside" zone,
 * nested rows) is not ported: the middle of a row is split into before/after, as Dealmate
 * does for `dndMode="flat"`.
 */
export interface DndRow {
  id: string;
  index: number;
}

export type DropPosition = 'before' | 'after';

export const useRowDnD = (
  row: DndRow,
  onDropRow: (draggedIndex: number, targetIndex: number, position: DropPosition) => void,
) => {
  const boundingBox = useRef<DOMRect | null>(null);
  const [rowRef, setRowRef] = useState<HTMLTableRowElement | null>(null);
  const [isAfter, setIsAfter] = useState(false);
  const [isBefore, setIsBefore] = useState(false);

  const [{ isDragging }, dragRef, previewRef] = useDrag({
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    previewOptions: {},
    item: () => row,
    type: 'row',
  });

  const dragDropManager = useDragDropManager();
  const monitor = dragDropManager.getMonitor();
  const [{ isOver }, dropRef] = useDrop({
    accept: 'row',
    drop: (dragged: DndRow) => {
      if (dragged.id === row.id) return;
      onDropRow(dragged.index, row.index, isBefore ? 'before' : 'after');
    },
    collect: (m) => ({ isOver: m.isOver(), canDrop: m.canDrop() }),
  });

  React.useEffect(
    () =>
      monitor.subscribeToOffsetChange(() => {
        const offset = monitor.getClientOffset();
        if (!boundingBox.current || !offset) return;
        const deltaY = offset.y - boundingBox.current.y;
        const targetHeight = boundingBox.current.height;
        if (deltaY < -2 || deltaY > targetHeight) {
          setIsAfter(false);
          setIsBefore(false);
        } else {
          setIsBefore(deltaY <= targetHeight / 2);
          setIsAfter(deltaY > targetHeight / 2);
        }
      }),
    [row.id, monitor, isOver],
  );

  function combinedRef(el: HTMLTableRowElement | null) {
    dropRef(el);
    previewRef(el);
    if (el) {
      setRowRef(el);
      boundingBox.current = el.getBoundingClientRect();
    }
  }

  return { combinedRef, isOver, isAfter, isBefore, dragRef, isDragging, rowRef };
};
