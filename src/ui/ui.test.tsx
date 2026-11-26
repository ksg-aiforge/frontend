import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react';
import type { ColumnDef } from '@tanstack/react-table';
import { ThemeProvider } from '@/ui/theme-provider';
import { Table } from '@/ui/table';
import { DeadlineCell, PriorityCell } from '@/ui/table/deadline-priority-cells';

interface Row { id: string; n: string; p: string; d: string }
const columns: ColumnDef<Row, any>[] = [
  { id: 'n', header: 'Номер', accessorKey: 'n' },
  { id: 'd', header: 'Срок', cell: ({ row }) => <DeadlineCell value={row.original.d} /> },
  { id: 'p', header: 'Приоритет', cell: ({ row }) => <PriorityCell value={row.original.p} /> },
];
const data: Row[] = [{ id: '1', n: '100-1', p: 'high', d: '2030-01-01' }];

describe('ported Table', () => {
  it('renders rows, density, grip gutter and totals', () => {
    const { container } = render(
      <ThemeProvider>
        <Table
          columns={columns}
          data={data}
          getRowId={(r) => r.id}
          density="compact"
          emptyText="Нет"
          reorderRow={() => undefined}
          totalsRow={{ label: 'Итого', values: { n: '1' }, labelColspan: 1 }}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('100-1')).toBeInTheDocument();
    expect(screen.getByText('Высокий')).toBeInTheDocument();
    expect(screen.getByText('Итого')).toBeInTheDocument();
    expect(container.querySelector('table[data-density="compact"]')).not.toBeNull();
    expect(container.querySelector('[data-dnd-grip]')).not.toBeNull();
  });

  it('shows the empty text', () => {
    render(
      <ThemeProvider>
        <Table columns={columns} data={[]} getRowId={(r) => r.id} emptyText="Нет строк" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Нет строк')).toBeInTheDocument();
  });
});

describe('pdf.worker', () => {
  it('public copy matches the installed pdfjs-dist', () => {
    const reactPdf = fs.realpathSync(path.join(process.cwd(), 'node_modules', 'react-pdf'));
    const installed = path.join(reactPdf, '..', 'pdfjs-dist', 'build', 'pdf.worker.min.js');
    const a = fs.readFileSync(installed);
    const b = fs.readFileSync(path.join(process.cwd(), 'public', 'pdf.worker.min.js'));
    expect(b.equals(a)).toBe(true);
  });
});
