import { buildExportTable, escapeCell, exportFileName, exportTendersXlsx, type ExportColumn } from './xlsx';

const toFile = jest.fn().mockResolvedValue(undefined);
const write = jest.fn((_data: unknown, _opts: unknown) => ({ toFile }));
jest.mock('write-excel-file/browser', () => ({
  __esModule: true,
  default: (data: unknown, opts: unknown) => write(data, opts),
}));

type Row = { a: string; b: string };
const columns: ExportColumn<Row>[] = [
  { header: 'A', text: (r) => r.a },
  { header: 'B', text: (r) => r.b, width: 30 },
];

describe('escapeCell', () => {
  it.each(['=SUM(A1)', '+1', '-1', '@cmd'])('prefixes %s with an apostrophe', (v) => {
    expect(escapeCell(v)).toBe(`'${v}`);
  });
  it.each(['обычный текст', '', '1 000 ₽', 'a=b', '−2 дн.', "'=x"])('leaves %p alone', (v) => {
    expect(escapeCell(v)).toBe(v);
  });
});

describe('buildExportTable', () => {
  it('writes a header row and one row per input row, in order, with formulas neutralised', () => {
    const rows: Row[] = [
      { a: '1', b: '=HYPERLINK("x")' },
      { a: '-5', b: 'ok' },
    ];
    expect(buildExportTable(rows, columns)).toEqual([
      ['A', 'B'],
      ['1', `'=HYPERLINK("x")`],
      [`'-5`, 'ok'],
    ]);
  });

  it('writes only the header row for no data', () => {
    expect(buildExportTable([], columns)).toEqual([['A', 'B']]);
  });
});

describe('exportTendersXlsx', () => {
  it('names the file by the demo date and writes bold headers and string cells', async () => {
    expect(exportFileName(new Date('2026-12-02T09:00:00+03:00'))).toBe('zayavki-2026-12-02.xlsx');
    await exportTendersXlsx([{ a: '=1', b: 'x' }], columns, new Date('2026-12-02T09:00:00+03:00'));
    expect(toFile).toHaveBeenCalledWith('zayavki-2026-12-02.xlsx');
    const [data, opts] = write.mock.calls[0] as [{ value: string; fontWeight?: string }[][], { columns: { width: number }[] }];
    expect(data[0].map((c) => c.value)).toEqual(['A', 'B']);
    expect(data[0].every((c) => c.fontWeight === 'bold')).toBe(true);
    expect(data[1].map((c) => c.value)).toEqual(["'=1", 'x']);
    expect(opts.columns.map((c) => c.width)).toEqual([16, 30]);
  });
});
