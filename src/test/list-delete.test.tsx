import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ModalsProvider } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import { api, DEFAULT_NOW } from '@/api';
import { DELETED_KEY } from '@/api/mock/store';
import { UI_MODALS } from '@/ui/modals';
import { ThemeProvider } from '@/ui/theme-provider';
import { TendersPage } from '@/pages/tenders';

jest.mock('write-excel-file/browser', () => ({ __esModule: true, default: jest.fn() }));
const push = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({ query: {}, isReady: true, pathname: '/tenders', push, replace: jest.fn() }),
}));
jest.setTimeout(30000);

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ModalsProvider modals={UI_MODALS}>
          <TendersPage />
        </ModalsProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  push.mockClear();
  window.sessionStorage.clear();
  await api.resetDemo();
});

const rowsOf = () => screen.queryAllByRole('row').slice(1).filter((row) => row.querySelectorAll('td').length > 1);
const waitRows = () => waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
const first = async () => (await api.listTenders({ filters: {}, sort: null, page: 1, pageSize: 1000, now: DEFAULT_NOW })).items[0];

describe('delete a tender from the list', () => {
  it('has a delete button at the end of every row, and no header title over it', async () => {
    renderPage();
    await waitRows();
    for (const row of rowsOf()) expect(within(row).getByRole('button', { name: /^Удалить заявку \S/ })).toBeInTheDocument();
    const headers = screen.getAllByRole('columnheader');
    expect(headers[headers.length - 1]).toHaveTextContent('');
  });

  it('names the tender in the label of its delete button', async () => {
    renderPage();
    await waitRows();
    const target = await first();
    expect(within(rowsOf()[0]).getByRole('button', { name: `Удалить заявку ${target.listings[0].number}` })).toBeInTheDocument();
  });

  it('moves focus to the delete button of the row that took the removed one\'s place', async () => {
    renderPage();
    await waitRows();
    await userEvent.click(within(rowsOf()[0]).getByRole('button', { name: /^Удалить заявку \S/ }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(document.activeElement).toBe(within(rowsOf()[0]).getByRole('button', { name: /^Удалить заявку \S/ })), { timeout: 3000 });
  });

  it('asks first, in the confirmation modal, and does not open the row', async () => {
    renderPage();
    await waitRows();
    const target = await first();
    await userEvent.click(within(rowsOf()[0]).getByRole('button', { name: /^Удалить заявку \S/ }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Удалить заявку?')).toBeInTheDocument();
    expect(within(dialog).getByText(new RegExp(target.listings[0].number))).toBeInTheDocument();
    expect(within(dialog).getByText(/вместе с комментариями и КП/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Отменить' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Удалить' })).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
    expect((await api.getTender(target.id))?.id).toBe(target.id);
  });

  it('keeps the tender when the user cancels', async () => {
    renderPage();
    await waitRows();
    const before = rowsOf().length;
    const target = await first();
    await userEvent.click(within(rowsOf()[0]).getByRole('button', { name: /^Удалить заявку \S/ }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(rowsOf()).toHaveLength(before);
    expect((await api.getTender(target.id))?.id).toBe(target.id);
  });

  it('removes the row on confirm, and the deletion survives a reload (localStorage) until ?reset=1', async () => {
    renderPage();
    await waitRows();
    const before = rowsOf().length;
    const target = await first();
    await userEvent.click(within(rowsOf()[0]).getByRole('button', { name: /^Удалить заявку \S/ }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(rowsOf()).toHaveLength(before - 1));
    expect(await api.getTender(target.id)).toBeNull();
    expect(window.localStorage.getItem(DELETED_KEY)).toContain(target.id);
    expect(push).not.toHaveBeenCalled();
    expect(screen.queryByText(target.listings[0].number, { selector: 'span' })).not.toBeInTheDocument();
    await api.resetDemo();
    expect((await api.getTender(target.id))?.id).toBe(target.id);
  });

  it('says so and keeps the row when the API fails', async () => {
    const show = jest.spyOn(notifications, 'show');
    const fail = jest.spyOn(api, 'deleteTender').mockRejectedValue(new Error('boom'));
    renderPage();
    await waitRows();
    const before = rowsOf().length;
    await userEvent.click(within(rowsOf()[0]).getByRole('button', { name: /^Удалить заявку \S/ }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(fail).toHaveBeenCalled());
    await waitFor(() => expect(JSON.stringify(show.mock.calls.at(-1))).toContain('Не удалось удалить заявку'));
    expect(rowsOf()).toHaveLength(before);
    fail.mockRestore();
    show.mockRestore();
  });
});
