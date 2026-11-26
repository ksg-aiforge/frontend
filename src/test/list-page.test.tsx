import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, DEFAULT_NOW } from '@/api';
import { renderUi } from '@/test/render';
import { TendersPage } from '@/pages/tenders';

const push = jest.fn();
const replace = jest.fn();
const mockRouter: { query: Record<string, string>; isReady: boolean; pathname: string; push: jest.Mock; replace: jest.Mock } = {
  query: {},
  isReady: true,
  pathname: '/tenders',
  push,
  replace,
};
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));

const NOW = DEFAULT_NOW;
const base = { sort: null, page: 1, pageSize: 1000, now: NOW };

beforeEach(async () => {
  push.mockClear();
  replace.mockClear();
  mockRouter.query = {};
  window.history.pushState({}, '', '/');
  window.sessionStorage.clear();
  await api.resetDemo();
});

const rowsOf = () => screen.queryAllByRole('row').slice(1);

describe('tenders list page', () => {
  it('shows the demo-data notice and a "демо" badge on mock rows only', async () => {
    renderUi(<TendersPage />);
    expect(screen.getByText(/Демо-данные: часть заявок взята с площадок 26\.11\.2026/)).toBeInTheDocument();
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
    const all = await api.listTenders({ ...base, filters: { admission: ['admitted'] } });
    expect(screen.getAllByTestId('demo-badge')).toHaveLength(all.items.filter((t) => t.mock).length);
  });

  it('shows when the list was updated and warns about failed sources', async () => {
    const real = await api.listTenders({ ...base, filters: {} });
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue({
      ...real,
      sources: [
        { source: 'tektorg', ok: false, error: 'timeout' },
        { source: 'click', ok: true },
      ],
    });
    renderUi(<TendersPage />);
    expect(await screen.findByText(/Обновлено 02\.12\.2026, 09:00 МСК/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(/Не удалось обновить площадки: ТЭК-Торг/);
    spy.mockRestore();
  });

  it('shows no source warning when every source is ok', async () => {
    renderUi(<TendersPage />);
    expect(await screen.findByText(/Обновлено/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('restores tab, filters, sort and page from the URL query', async () => {
    mockRouter.query = { tab: 'review', quick: 'burning', sort: 'title:asc' };
    renderUi(<TendersPage />);
    expect(screen.getByRole('tab', { name: 'На проверке' })).toHaveAttribute('aria-selected', 'true');
    const expected = await api.listTenders({
      ...base,
      filters: { admission: ['review'], quick: 'burning' },
      sort: { key: 'title', dir: 'asc' },
    });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(screen.getByRole('button', { name: /Горит/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('ignores an invalid URL query', async () => {
    mockRouter.query = { tab: 'zzz', page: '-3', sort: 'x:y' };
    renderUi(<TendersPage />);
    expect(screen.getByRole('tab', { name: 'Допущены' })).toHaveAttribute('aria-selected', 'true');
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
  });

  it('writes tab changes to the URL with a shallow replace', async () => {
    renderUi(<TendersPage />);
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
    await userEvent.click(screen.getByRole('tab', { name: 'Исключены' }));
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith(
        { pathname: '/tenders', query: { tab: 'excluded' } },
        undefined,
        { shallow: true },
      ),
    );
  });

  it('offers the demo reset button while the mock API is active', () => {
    renderUi(<TendersPage />);
    expect(screen.getByRole('button', { name: 'Сбросить демо-данные' })).toBeInTheDocument();
  });

  it('shows loading, not the empty message, before the first response', async () => {
    renderUi(<TendersPage />);
    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
    expect(screen.queryByText('Ничего не найдено')).not.toBeInTheDocument();
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
  });

  it('shows an error with retry when the query fails', async () => {
    const spy = jest.spyOn(api, 'listTenders').mockRejectedValue(new Error('boom'));
    renderUi(<TendersPage />);
    expect(await screen.findByText('Не удалось загрузить заявки')).toBeInTheDocument();
    expect(screen.queryByText('Ничего не найдено')).not.toBeInTheDocument();
    spy.mockRestore();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
  });

  it('shows the admitted tab by default in queue order', async () => {
    renderUi(<TendersPage />);
    const expected = await api.listTenders({ ...base, filters: { admission: ['admitted'] } });
    expect(expected.total).toBeGreaterThan(0);
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(screen.getByRole('tab', { name: 'Допущены' })).toHaveAttribute('aria-selected', 'true');
    const first = expected.items[0];
    expect(within(rowsOf()[0]).getByText(first.listings[0].number)).toBeInTheDocument();
  });

  it('switches to the review and excluded tabs', async () => {
    renderUi(<TendersPage />);
    for (const [label, state] of [
      ['На проверке', 'review'],
      ['Исключены', 'excluded'],
    ] as const) {
      const expected = await api.listTenders({ ...base, filters: { admission: [state] } });
      await userEvent.click(screen.getByRole('tab', { name: label }));
      if (expected.total === 0) {
        expect(await screen.findByText('Ничего не найдено')).toBeInTheDocument();
      } else {
        await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
      }
    }
  });

  it('applies the burning quick filter when its counter is clicked', async () => {
    renderUi(<TendersPage />);
    const expected = await api.listTenders({
      ...base,
      filters: { admission: ['admitted'], quick: 'burning' },
    });
    const all = await api.listTenders({ ...base, filters: { admission: ['admitted'] } });
    expect(expected.total).toBeGreaterThan(0);
    expect(expected.total).toBeLessThan(all.total);
    await waitFor(() => expect(rowsOf()).toHaveLength(all.total));
    await userEvent.click(screen.getByRole('button', { name: /горит/i }));
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.total));
  });

  it('shows the empty state when nothing matches', async () => {
    renderUi(<TendersPage />);
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
    await userEvent.type(screen.getByPlaceholderText(/Поиск/), 'zzzz-nothing-zzzz');
    expect(await screen.findByText('Ничего не найдено')).toBeInTheDocument();
  });

  it('opens the card on row click', async () => {
    renderUi(<TendersPage />);
    const expected = await api.listTenders({ ...base, filters: { admission: ['admitted'] } });
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
    await userEvent.click(within(rowsOf()[0]).getByText(expected.items[0].customer.name));
    expect(push).toHaveBeenCalledWith(`/tenders/${expected.items[0].id}`);
  });

  it('toggles sorting by clicking the deadline header', async () => {
    renderUi(<TendersPage />);
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
    const th = () => screen.getByRole('columnheader', { name: /Срок подачи/ });
    const btn = () => within(th()).getByRole('button');
    await userEvent.click(btn());
    await waitFor(() => expect(th()).toHaveAttribute('aria-sort', 'ascending'));
    await userEvent.click(btn());
    await waitFor(() => expect(th()).toHaveAttribute('aria-sort', 'descending'));
    await userEvent.click(btn());
    await waitFor(() => expect(th()).not.toHaveAttribute('aria-sort'));
  });

  it('has a CSV export button and a reset-demo button that calls resetDemo', async () => {
    renderUi(<TendersPage />);
    expect(screen.getByRole('button', { name: 'Экспорт CSV' })).toBeInTheDocument();
    const reset = screen.getByRole('button', { name: 'Сбросить демо-данные' });
    const spy = jest.spyOn(api, 'resetDemo');
    await userEvent.click(reset);
    await waitFor(() => expect(spy).toHaveBeenCalled());
    spy.mockRestore();
  });

  it('saves its query string in sessionStorage after a state change', async () => {
    renderUi(<TendersPage />);
    await waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
    await userEvent.click(screen.getByRole('tab', { name: /На проверке/ }));
    await waitFor(() => expect(window.sessionStorage.getItem('aiforge.list.query.v1')).toBe('tab=review'));
  });
});
