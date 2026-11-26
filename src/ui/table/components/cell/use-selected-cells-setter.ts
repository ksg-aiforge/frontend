import { useCallback } from 'react';
import { useTableContext } from '../../context/table-context';

export const useSelectedCellsSetter = () => {
  const { allCells, rows } = useTableContext();

  return useCallback(
    (id: string, metaKey?: boolean, shiftKey?: boolean) =>
      (selectedCells: string[]) => {
        //TODO: find out why it's working without this
        // if (
        //   selectedCells?.length &&
        //   editingCell &&
        //   selectedCells.includes(editingCell) &&
        //   !selectedCells.includes(id)
        // ) {
        //   const [rowId] = editingCell.split('_');
        //   const currentRow = rows.find(({ id }) => id === rowId);
        //   const currentCell: any = currentRow
        //     ?.getVisibleCells()
        //     ?.find((cell) => cell.id === editingCell);
        //   onBlur?.(currentCell);
        // }
        if (metaKey && Array.isArray(selectedCells)) {
          return [...selectedCells, id];
        }
        if (shiftKey) {
          const currentCell = allCells.find((c) => c.id === id);

          if (currentCell) {
            const selectedRowId =
              selectedCells[selectedCells.length - 1]?.split('_')[0];
            const currentRowId = currentCell.row.id;
            const currentCellId = currentCell.id;
            const currentCellColumnId = currentCell.column.id;

            let isStartFound = false;
            let isEndFound = false;
            const betweenRows = rows.filter((r) => {
              if (r.id === selectedRowId || r.id === currentRowId) {
                if (!isStartFound) {
                  isStartFound = true;
                  return false;
                } else {
                  isEndFound = true;
                }
              }
              return isStartFound && !isEndFound;
            });
            const betweenCells = betweenRows
              .map(
                (r) =>
                  r
                    .getAllCells()
                    .find((c) => c.column.id === currentCellColumnId)?.id,
              )
              .filter(Boolean) as string[];

            return [...selectedCells, ...betweenCells, currentCellId];
          }
        }
        return [id];
      },
    [allCells, rows],
  );
};
