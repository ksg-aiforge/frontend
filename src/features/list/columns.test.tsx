import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '@/ui/theme-provider';
import { Table } from '@/ui/table';
import { makeTender } from '@/test/factory';
import type { TenderSummary } from '@/model/tender';
import { buildTableColumns, LIST_COLUMNS, LIST_MIN_WIDTH, SORT_KEY_BY_COLUMN } from './columns';

const columns = buildTableColumns();
const draw = (rows: TenderSummary[], extra: Partial<React.ComponentProps<typeof Table<TenderSummary>>> = {}) =>
  render(
    <ThemeProvider>
      <Table<TenderSummary> columns={columns} data={rows} getRowId={(t) => t.id} emptyText="-" density="compact" {...extra} />
    </ThemeProvider>,
  );

describe('list column budget', () => {
  it('the grow shares leave room for the title and the table fits the 1280 container (1040 px, sidebar expanded)', () => {
    expect(LIST_COLUMNS.reduce((sum, c) => sum + (c.grow ?? 0), 0)).toBeLessThanOrEqual(1);
    expect(LIST_MIN_WIDTH).toBeLessThanOrEqual(1040);
  });
});

describe('list columns', () => {
  it('names the score «Балл», the price «ЦКП» with a tooltip, and the deadline without «МСК»', () => {
    expect(LIST_COLUMNS.map((c) => c.header)).toEqual(['Балл', 'Номер и название', 'Вендор', 'Заказчик', 'Площадка', 'Срок подачи', 'НМЦ', 'ЦКП', 'Статус', 'Товары']);
    expect(LIST_COLUMNS.find((c) => c.id === 'offer')?.headerTip).toBe('Цена из КП');
  });

  it('sorts by score, title, vendor, customer, source, deadline, НМЦ, ЦКП and status', () => {
    expect(Object.keys(SORT_KEY_BY_COLUMN).sort()).toEqual(['customer', 'deadline', 'nmc', 'offer', 'score', 'source', 'status', 'title', 'vendors'].sort());
    expect(SORT_KEY_BY_COLUMN.offer).toBe('offer');
    expect(SORT_KEY_BY_COLUMN.vendors).toBe('vendor');
  });

  it('centres the score and keeps the room for the sort arrow in every sortable header', () => {
    expect(LIST_COLUMNS.find((c) => c.id === 'score')?.align).toBe('center');
    draw([makeTender()], { onSort: () => undefined });
    for (const th of screen.getAllByRole('columnheader')) {
      const sortable = within(th).queryByRole('button');
      // The arrow is in the flow of the header button, not hanging outside it.
      if (sortable) expect(sortable.querySelector('svg')).not.toBeNull();
    }
  });

  it('fits a 1280 px window with the sidebar open (1040 px of content, 2 px of border)', () => {
    expect(LIST_MIN_WIDTH).toBeLessThanOrEqual(1038);
  });

  it('shows product status and keeps a neutral value for older API responses', () => {
    draw([
      makeTender({ id: 'found', productState: 'found' }),
      makeTender({ id: 'review', productState: 'review' }),
      makeTender({ id: 'legacy' }),
    ]);
    expect(screen.getByText('Найдены')).toBeInTheDocument();
    expect(screen.getByText('Проверка')).toBeInTheDocument();
    expect(screen.getByText('Не рассчитан')).toBeInTheDocument();
  });

  it('shows the B2B-Center source name', () => {
    draw([makeTender({
      listings: [{ source: 'b2bcenter', number: 'B2B-1', url: 'https://example.test/b2bcenter/B2B-1' }],
    })]);
    expect(screen.getByText('B2B-Center')).toBeInTheDocument();
  });
});

describe('vendors cell', () => {
  const cell = () => screen.getByTestId('vendors-cell');

  it('is one element: the first vendor and «+N» inside the same tag', () => {
    draw([makeTender({ vendors: ['kaspersky', 'drweb', 'yandex', 'usergate'] })]);
    expect(screen.getAllByTestId('vendors-cell')).toHaveLength(1);
    expect(cell()).toHaveTextContent('Kaspersky+3');
  });

  it('shows only the name for a single vendor, with no «+N»', () => {
    draw([makeTender({ vendors: ['kaspersky'] })]);
    expect(cell()).toHaveTextContent(/^Kaspersky$/);
  });

  it('shows nothing for no vendors', () => {
    draw([makeTender({ vendors: [] })]);
    expect(screen.queryByTestId('vendors-cell')).not.toBeInTheDocument();
  });

  it('lists all vendors one per line in the tooltip', async () => {
    draw([makeTender({ vendors: ['kaspersky', 'drweb', 'yandex'] })]);
    await userEvent.hover(cell());
    const tip = await screen.findByTestId('vendors-tip');
    expect([...tip.children].map((c) => c.textContent)).toEqual(['Kaspersky', 'Dr.Web', 'Яндекс']);
  });

  it('shows no tooltip for a single vendor that fits', async () => {
    draw([makeTender({ vendors: ['kaspersky'] })]);
    await userEvent.hover(cell());
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId('vendors-tip')).not.toBeInTheDocument();
  });
});
