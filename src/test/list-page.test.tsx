import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, DEFAULT_NOW } from '@/api';
import { renderUi } from '@/test/render';
import TendersPage from '@/pages/tenders';

const push = jest.fn();
jest.mock('next/router', () => ({ useRouter: () => ({ push }) }));

const NOW = DEFAULT_NOW;
const base = { sort: null, page: 1, pageSize: 1000, now: NOW };

beforeEach(async () => {
  push.mockClear();
  window.history.pushState({}, '', '/');
  await api.resetDemo();
});

const rowsOf = () => screen.getAllByRole('row').slice(1);

describe('tenders list page', () => {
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
    await userEvent.click(th());
    await waitFor(() => expect(th()).toHaveAttribute('aria-sort', 'ascending'));
    await userEvent.click(th());
    await waitFor(() => expect(th()).toHaveAttribute('aria-sort', 'descending'));
    await userEvent.click(th());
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
});
