import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ThemeProvider } from '@/ui/theme-provider';
import { growWidth, Table } from './table';

describe('growWidth', () => {
  it('keeps the base width when nothing is spare or the column does not grow', () => {
    expect(growWidth(100, 0.2, 0)).toBe(100);
    expect(growWidth(100, 0.2, -50)).toBe(100);
    expect(growWidth(100, undefined, 300)).toBe(100);
  });
  it('adds its share of the spare room, rounded down', () => {
    expect(growWidth(100, 0.2, 165)).toBe(133);
    expect(growWidth(100, 0.5, 11)).toBe(105);
  });
  it('shares of 1 or less never take more than the spare room', () => {
    const extra = 200;
    const shares = [0.18, 0.22, 0.1];
    const total = shares.reduce((sum, g) => sum + (growWidth(0, g, extra)), 0);
    expect(total).toBeLessThanOrEqual(extra);
  });
});

it('fetches more only when vertical scrolling down reaches the bottom', () => {
  const fetchMore = jest.fn();
  render(
    <ThemeProvider>
      <Table
        columns={[{ id: 'name', header: 'Name', accessorKey: 'name' }]}
        data={[{ id: '1', name: 'One' }]}
        getRowId={(row) => row.id}
        emptyText="Empty"
        fetchMore={fetchMore}
      />
    </ThemeProvider>,
  );
  const viewport = screen.getByRole('table').closest('.mantine-ScrollArea-viewport') as HTMLElement;
  Object.defineProperties(viewport, {
    scrollHeight: { configurable: true, value: 500 },
    clientHeight: { configurable: true, value: 100 },
  });

  fireEvent.scroll(viewport, { target: { scrollLeft: 0, scrollTop: 100 } });
  fireEvent.scroll(viewport, { target: { scrollLeft: 0, scrollTop: 399 } });
  fireEvent.scroll(viewport, { target: { scrollLeft: 0, scrollTop: 399 } });
  fireEvent.scroll(viewport, { target: { scrollLeft: 10, scrollTop: 400 } });

  expect(fetchMore).toHaveBeenCalledTimes(1);
});

it('fetches more when the current rows do not fill the viewport', async () => {
  const fetchMore = jest.fn();
  const clientHeight = jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100);
  const scrollHeight = jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(50);
  render(
    <ThemeProvider>
      <Table
        columns={[{ id: 'name', header: 'Name', accessorKey: 'name' }]}
        data={[]}
        getRowId={(row: { id: string }) => row.id}
        emptyText="Empty"
        fetchMore={fetchMore}
      />
    </ThemeProvider>,
  );

  await waitFor(() => expect(fetchMore).toHaveBeenCalledTimes(1));
  clientHeight.mockRestore();
  scrollHeight.mockRestore();
});

it('restores the existing viewport scroll position', async () => {
  render(
    <ThemeProvider>
      <Table
        columns={[{ id: 'name', header: 'Name', accessorKey: 'name' }]}
        data={[{ id: '1', name: 'One' }]}
        getRowId={(row) => row.id}
        emptyText="Empty"
        initialScrollTop={240}
      />
    </ThemeProvider>,
  );
  const viewport = screen.getByRole('table').closest('.mantine-ScrollArea-viewport') as HTMLElement;
  await waitFor(() => expect(viewport.scrollTop).toBe(240));
});
