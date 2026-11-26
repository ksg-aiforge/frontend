import { Row as RowType, Table } from '@tanstack/react-table';
import React from 'react';
import { useRouter } from 'next/router';
import { Table as MantineTable } from '@mantine/core';
import classes from './row.module.css';
import cx from 'clsx';
import { useRowDnD } from './useRowDnD';
import { ICatalogMetaData } from '../../../dto';
import { TableModes } from '../../table.types';
import { IconGripVertical } from '@tabler/icons-react';
import { Checkbox } from '../../../checkbox';
import { isModifiedClick } from '../../../smart-link';

export interface RowProps extends RowType<any>, React.PropsWithChildren {
  mode: TableModes;
  children: React.ReactNode;
  reorderRow?: (
    draggedRowId: string,
    targetRowId: string,
    position: 'before' | 'after' | 'inside',
  ) => void;
  dndMode?: 'tree' | 'flat';
  table: Table<any>;
  onDragStart?: () => void;
  onRowHover?: (meta: ICatalogMetaData) => void;
  pinFirstColumn?: boolean;
  localRowId?: string;
  isSelected?: boolean;
  onToggleSelected?: () => void;
}

export const Row: React.FC<RowProps> = ({
  id,
  mode,
  children,
  table,
  reorderRow,
  dndMode,
  onDragStart,
  onRowHover,
  pinFirstColumn,
  localRowId,
  isSelected,
  onToggleSelected,
  ...props
}) => {
  const { push } = useRouter();

  const {
    combinedRef,
    isOver,
    isAfter,
    isBefore,
    dragRef,
    isDragging,
    rowRef,
  } = useRowDnD(
    {
      id,
      ...props,
    },
    reorderRow,
    dndMode,
  );

  const rowMeta = props.original.meta;
  const href: string | undefined = rowMeta?.href?.toString();

  const openInNewTab = () =>
    href && window.open(href, '_blank', 'noopener,noreferrer');

  // <tr> нельзя обернуть в <a> (невалидная разметка), поэтому семантику ссылки
  // повторяем руками тем же предикатом, что и SmartLink: обычный клик — переход
  // в текущей вкладке через роутер, Ctrl/Cmd/Shift/средняя кнопка — новая вкладка.
  const handleClick = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (!href) return;
    if (isModifiedClick(e)) {
      openInNewTab();
      return;
    }
    push(href);
  };

  // Средняя кнопка не порождает onClick — ловим отдельным обработчиком.
  const handleAuxClick = (e: React.MouseEvent<HTMLTableRowElement>) => {
    if (href && e.button === 1) openInNewTab();
  };

  return (
    <MantineTable.Tr
      ref={combinedRef}
      tabIndex={0}
      data-selected={isSelected ? '' : undefined}
      onClick={handleClick}
      onMouseEnter={onRowHover ? () => onRowHover(rowMeta) : undefined}
      onFocus={onRowHover ? () => onRowHover(rowMeta) : undefined}
      onAuxClick={handleAuxClick}
      // Гасим автоскролл-курсор, который браузер включает по средней кнопке.
      onMouseDown={(e) => {
        if (href && e.button === 1) e.preventDefault();
      }}
      onDragStart={onDragStart}
      className={cx(
        classes.row,
        (rowMeta?.href || rowMeta.type === 'list') && classes.list,
        {
          [classes.archive]: props.original.meta.archive,
          [classes.highlightFull]: isDragging,
          [classes.highlightBorders]:
            !isDragging && isOver && !isAfter && !isBefore,
          [classes.highlightTop]: !isDragging && isOver && isBefore,
          [classes.highlightBottom]: !isDragging && isOver && isAfter,
          [classes.dragging]: isDragging,
          [classes.withoutTopBorder]: rowMeta.withoutTopBorder,
          [classes.withoutBottomBorder]: rowMeta.withoutBottomBorder,
        },
      )}
    >
      {typeof isSelected === 'boolean' && (
        <MantineTable.Td>
          <Checkbox
            checked={!!isSelected}
            onChange={(e) => {
              e.stopPropagation();
              onToggleSelected?.();
            }}
          />
        </MantineTable.Td>
      )}
      {reorderRow && (
        <MantineTable.Td
          // data-dnd-grip — крючок для cell.module.css (не хешированное имя
          // класса, живёт через границу CSS-модулей): первая ячейка данных
          // рядом с жёлобом не должна ещё и сама себе добавлять инсет 22px,
          // иначе левый отступ строки удваивается до 44px (P2-8 ревью волны 1).
          data-dnd-grip
          className={cx(classes.dndGrip, {
            [classes.pin]: pinFirstColumn,
          })}
        >
          <div ref={(el) => { dragRef(el); }}>
            <IconGripVertical stroke={1} width={16} />
          </div>
        </MantineTable.Td>
      )}
      {children}
    </MantineTable.Tr>
  );
};
