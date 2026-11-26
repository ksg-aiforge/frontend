import { render, screen } from '@testing-library/react';
import { ThemeProvider } from '@/ui/theme-provider';
import { ModalsProvider } from '@mantine/modals';
import { Table } from '@/ui/table';
import { ColumnDataType } from '@/ui/dto';

it('renders table', async () => {
  const mk = (i: number, d: string, p: string) => ({
    meta: { id: `r${i}`, sortIndex: i } as any,
    value: [
      { value: `n${i}`, meta: { columnId: 'n' } as any },
      { value: d, meta: { columnId: 'd' } as any },
      { value: p, meta: { columnId: 'p' } as any },
    ],
  });
  render(
    <ThemeProvider><ModalsProvider>
      <Table
        columns={[
          { id: 'n', label: 'Номер', viewable: true, data_type: ColumnDataType.STRING },
          { id: 'd', label: 'Срок', viewable: true, data_type: ColumnDataType.DEADLINE },
          { id: 'p', label: 'Приоритет', viewable: true, data_type: ColumnDataType.PRIORITY },
        ]}
        data={[mk(1, '2026-12-01', 'high')]}
        density="compact" emptyText="x" reorderRow={() => undefined}
        totalsRow={{ label: 'Итого', values: { n: '1' } }}
      />
    </ModalsProvider></ThemeProvider>,
  );
  expect(await screen.findByText('n1')).toBeTruthy();
  expect(screen.getByText('Высокий')).toBeTruthy();
  expect(screen.getByText('Итого')).toBeTruthy();
});
