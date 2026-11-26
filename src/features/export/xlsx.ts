import { mskDateKey } from '@/domain/format';
import { ru } from '@/i18n/ru';

export type ExportColumn<T> = {
  header: string;
  /** The cell text exactly as the table shows it. */
  text: (row: T) => string;
  /** Column width in characters. */
  width?: number;
};

/** Spreadsheet apps evaluate cells starting with these characters as formulas. */
const FORMULA_START = /^[=+\-@]/;

/** A leading apostrophe keeps a text cell from being read as a formula. */
export const escapeCell = (value: string): string => (FORMULA_START.test(value) ? `'${value}` : value);

/** Header row and one row per table row, as plain strings (formulas neutralised). */
export function buildExportTable<T>(rows: T[], columns: ExportColumn<T>[]): string[][] {
  return [columns.map((c) => escapeCell(c.header)), ...rows.map((r) => columns.map((c) => escapeCell(c.text(r))))];
}

export const exportFileName = (now: Date): string => ru.list.xlsx.fileName(mskDateKey(now));

/**
 * Writes `rows` (exactly what the table renders: current filters and sort, all pages) as an .xlsx file and
 * downloads it. The library is loaded on the click, not with the page.
 */
export async function exportTendersXlsx<T>(rows: T[], columns: ExportColumn<T>[], now: Date): Promise<void> {
  const { default: writeExcelFile } = await import('write-excel-file/browser');
  const table = buildExportTable(rows, columns);
  const data = table.map((cells, i) =>
    cells.map((value) => ({ type: String, value, ...(i === 0 ? { fontWeight: 'bold' as const } : null) })),
  );
  await writeExcelFile(data, {
    sheet: ru.list.xlsx.sheet,
    columns: columns.map((c) => ({ width: c.width ?? 16 })),
    stickyRowsCount: 1,
  }).toFile(exportFileName(now));
}
