import { useMemo } from 'react';
import { Cell as CellType, Row } from '@tanstack/react-table';
import { ICatalogData } from '../../../dto';

import { useTableContext } from '../../context/table-context';

export const useCalculated = (cell: CellType<any, unknown>, row: Row<any>) => {
  const { columns } = useTableContext();
  const column = useMemo(
    () => columns.find((c) => c.id === cell.column.id),
    [cell.column.id, columns],
  );
  const cellMeta = useMemo(
    () =>
      row.original.value.find(
        (c: ICatalogData) => c.meta.columnId === cell.column.id,
      )?.meta,
    [cell.column.id, row.original.value],
  );
  const editable = useMemo(
    () => Boolean(cellMeta?.editable) || Boolean(row.original.meta.editable),
    [cellMeta?.editable, row.original.meta.editable],
  );
  const calculated = useMemo(
    () =>
      Boolean(cellMeta?.calculated) || Boolean(row.original.meta.calculated),
    [cellMeta?.calculated, row.original.meta.calculated],
  );
  const match = useMemo(
    () => cellMeta?.match || column?.match,
    [cellMeta?.match, column?.match],
  );
  const postfix = useMemo(
    () => cellMeta?.postfix || column?.postfix,
    [cellMeta?.postfix, column?.postfix],
  );
  const prefix = useMemo(
    () => cellMeta?.prefix || column?.prefix,
    [cellMeta?.prefix, column?.prefix],
  );
  const blocked = useMemo(
    () => cellMeta?.blocked || column?.blocked,
    [cellMeta?.blocked, column?.blocked],
  );

  return {
    column,
    cellMeta,
    editable,
    calculated,
    match,
    postfix,
    prefix,
    blocked,
  };
};
