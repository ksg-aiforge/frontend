import fs from 'fs';
import path from 'path';
import { render, screen, fireEvent } from '@testing-library/react';
import type { ColumnDef } from '@tanstack/react-table';
import { ThemeProvider } from '@/ui/theme-provider';
import { Table, moveTarget } from '@/ui/table/table';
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

const three: Row[] = [
  { id: '1', n: 'A', p: 'low', d: '2030-01-01' },
  { id: '2', n: 'B', p: 'low', d: '2030-01-01' },
  { id: '3', n: 'C', p: 'low', d: '2030-01-01' },
];

describe('Table without reorderRow', () => {
  it('renders rows (no DnD crash), no grip, and opens a row by click, Enter and Space', () => {
    const onRowClick = jest.fn();
    const { container } = render(
      <ThemeProvider>
        <Table columns={columns} data={three} getRowId={(r) => r.id} emptyText="x" onRowClick={onRowClick} />
      </ThemeProvider>,
    );
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(container.querySelector('[data-dnd-grip]')).toBeNull();
    const row = screen.getByText('B').closest('tr') as HTMLElement;
    fireEvent.click(row);
    fireEvent.keyDown(row, { key: 'Enter' });
    fireEvent.keyDown(row, { key: ' ' });
    fireEvent.keyDown(row, { key: 'a' });
    expect(onRowClick).toHaveBeenCalledTimes(3);
    expect(onRowClick).toHaveBeenCalledWith(three[1]);
  });

  it('does not open the row from a key pressed inside a cell control', () => {
    const onRowClick = jest.fn();
    render(
      <ThemeProvider>
        <Table
          columns={[{ id: 'n', header: 'N', cell: () => <input aria-label="in" /> }]}
          data={three}
          getRowId={(r) => r.id}
          emptyText="x"
          onRowClick={onRowClick}
        />
      </ThemeProvider>,
    );
    fireEvent.keyDown(screen.getAllByLabelText('in')[0], { key: 'Enter' });
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('shows skeleton rows while loading, and not the empty text', () => {
    const { container } = render(
      <ThemeProvider>
        <Table columns={columns} data={[]} getRowId={(r) => r.id} emptyText="Нет строк" loading />
      </ThemeProvider>,
    );
    expect(container.querySelectorAll('tbody tr')).toHaveLength(6);
    expect(screen.queryByText('Нет строк')).toBeNull();
  });

  it('renders the totals row with a label spanning several columns', () => {
    const { container } = render(
      <ThemeProvider>
        <Table
          columns={columns}
          data={three}
          getRowId={(r) => r.id}
          emptyText="x"
          totalsRow={{ label: 'Итого', values: { p: '9' }, labelColspan: 2 }}
        />
      </ThemeProvider>,
    );
    const cells = container.querySelectorAll('tfoot td');
    expect(cells).toHaveLength(2);
    expect(cells[0].getAttribute('colspan')).toBe('2');
    expect(cells[1]).toHaveTextContent('9');
  });
});

describe('Table reorder', () => {
  it('moveTarget gives the final index for every direction and position', () => {
    expect(moveTarget(0, 2, 'before')).toBe(1);
    expect(moveTarget(0, 2, 'after')).toBe(2);
    expect(moveTarget(2, 0, 'before')).toBe(0);
    expect(moveTarget(2, 0, 'after')).toBe(1);
  });

  it('shows the grip gutter and keeps a grip click from opening the row', () => {
    const onRowClick = jest.fn();
    const { container } = render(
      <ThemeProvider>
        <Table
          columns={columns}
          data={three}
          getRowId={(r) => r.id}
          emptyText="x"
          reorderRow={() => undefined}
          onRowClick={onRowClick}
        />
      </ThemeProvider>,
    );
    const grips = container.querySelectorAll('tbody [data-dnd-grip]');
    expect(grips).toHaveLength(3);
    fireEvent.click(grips[0]);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it('calls reorderRow after a drag and drop of the first row below the last (HTML5 backend events)', () => {
    const reorderRow = jest.fn();
    const { container } = render(
      <ThemeProvider>
        <Table columns={columns} data={three} getRowId={(r) => r.id} emptyText="x" reorderRow={reorderRow} />
      </ThemeProvider>,
    );
    const rows = container.querySelectorAll('tbody tr');
    const grip = rows[0].querySelector('[data-dnd-grip] div') as HTMLElement;
    const dataTransfer = { setData: jest.fn(), getData: jest.fn(), setDragImage: jest.fn(), dropEffect: 'move', types: [] };
    fireEvent.dragStart(grip, { dataTransfer });
    fireEvent.dragEnter(rows[2], { dataTransfer, clientY: 5 });
    fireEvent.dragOver(rows[2], { dataTransfer, clientY: 5 });
    fireEvent.drop(rows[2], { dataTransfer, clientY: 5 });
    fireEvent.dragEnd(grip, { dataTransfer });
    expect(reorderRow).toHaveBeenCalledTimes(1);
    const [from, to] = reorderRow.mock.calls[0];
    expect(from).toBe(0);
    expect([1, 2]).toContain(to);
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
