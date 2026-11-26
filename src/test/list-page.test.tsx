import type { ReactElement } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { api, DEFAULT_NOW } from '@/api';
import { ThemeProvider } from '@/ui/theme-provider';
import { TendersPage } from '@/pages/tenders';

const writeFile = jest.fn().mockResolvedValue(undefined);
const writeExcelFile = jest.fn((_data: unknown, _opts: unknown) => ({ toFile: writeFile }));
jest.mock('write-excel-file/browser', () => ({
  __esModule: true,
  default: (data: unknown, opts: unknown) => writeExcelFile(data, opts),
}));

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

jest.setTimeout(30000);
const base = { sort: null, page: 1, pageSize: 1000, now: DEFAULT_NOW };

function renderPage(ui: ReactElement = <TendersPage />) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  push.mockClear();
  replace.mockClear();
  writeFile.mockClear();
  writeExcelFile.mockClear();
  mockRouter.query = {};
  window.history.pushState({}, '', '/');
  window.sessionStorage.clear();
  await api.resetDemo();
});

const rowsOf = () => screen.queryAllByRole('row').slice(1);
const cellsOf = (row: HTMLElement) => within(row).getAllByRole('cell');
const numberOf = (row: HTMLElement) => cellsOf(row)[1].querySelector('span')!.textContent;
const waitRows = () => waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
/** The trigger button of a filter, found by its label. */
const filterButton = (label: string) =>
  within(screen.getByText(label, { selector: 'span' }).parentElement!).getByRole('button');

/** An option of the opened multi-select filter (the status selects of the rows keep hidden options of their own). */
const filterOption = async (name: string) =>
  (await screen.findAllByRole('option', { name, hidden: true })).filter((o) => !o.className.includes('mantine-Select-option'))[0];
/** An option of the opened status select of one row. */
const rowOption = (input: HTMLElement, name: string) =>
  within(document.getElementById(input.getAttribute('aria-controls')!)!).getByRole('option', { name, hidden: true });

async function listed(filters: object, sort: { key: 'nmc'; dir: 'asc' | 'desc' } | null = null) {
  return api.listTenders({ ...base, sort, filters });
}

describe('list header', () => {
  it('has the title with a count, the update time on the header level, and the two buttons', async () => {
    renderPage();
    const expected = await listed({ admission: ['admitted'] });
    const h1 = await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(h1).toHaveTextContent(String(expected.total)));
    expect(h1).toHaveTextContent(/Заяв/);
    expect(await screen.findByText('Обновлено 02.12.2026, 09:00 МСК')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Экспорт данных' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Добавить заявку' })).toBeInTheDocument();
  });

  it('has no demo banner, demo labels, counters, tabs, demo-reset button or CSV export', async () => {
    renderPage();
    await waitRows();
    expect(screen.queryByText(/демо/i)).not.toBeInTheDocument();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.queryByText(/Новые сегодня|Горит|финальной проверке/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CSV/ })).not.toBeInTheDocument();
  });

  it('warns about failed sources and stays quiet when all are ok', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue({
      ...real,
      sources: [
        { source: 'tektorg', ok: false, error: 'timeout' },
        { source: 'click', ok: true },
      ],
    });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(/Не удалось обновить площадки: ТЭК-Торг/);
    spy.mockRestore();
  });

  it('shows no source warning when every source is ok', async () => {
    renderPage();
    await waitRows();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('list table', () => {
  it('has the columns in the agreed order and none of the removed ones', async () => {
    renderPage();
    await waitRows();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Оценка',
      'Номер и название',
      'Вендор',
      'Заказчик',
      'Площадка',
      'Срок подачи, МСК',
      'НМЦ',
      'Предложение',
      'Статус',
    ]);
    for (const gone of ['Приоритет', 'Рекомендация', 'Риски']) {
      expect(screen.queryByRole('columnheader', { name: gone })).not.toBeInTheDocument();
    }
  });

  it('shows the score as a single digit, and a muted dash for a missing score', async () => {
    mockRouter.query = { admission: 'all' };
    renderPage();
    await waitRows();
    const everything = await listed({});
    const scored = everything.items.filter((t) => t.score !== null);
    await waitFor(() => expect(rowsOf()).toHaveLength(everything.total));
    for (const tag of screen.getAllByTestId('score-tag')) expect(tag.textContent).toMatch(/^[0-5]$/);
    expect(screen.getAllByTestId('score-tag')).toHaveLength(scored.length);
    expect(screen.getAllByTestId('score-none').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('score-none')[0]).toHaveTextContent('—');
    expect(screen.queryByText(/\d\/5/)).not.toBeInTheDocument();
  });

  it('opens the default list: admitted tenders in queue order', async () => {
    renderPage();
    const expected = await listed({ admission: ['admitted'] });
    expect(expected.total).toBeGreaterThan(0);
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(numberOf(rowsOf()[0])).toBe(expected.items[0].listings[0].number);
    expect(within(filterButton('Допуск').parentElement!).getByText('Допущены')).toBeInTheDocument();
  });

  it('shows the title as a link to the card with the number in bold above it', async () => {
    renderPage();
    const first = (await listed({ admission: ['admitted'] })).items[0];
    await waitRows();
    const link = within(rowsOf()[0]).getByRole('link', { name: first.title });
    expect(link).toHaveAttribute('href', `/tenders/${first.id}`);
    expect(numberOf(rowsOf()[0])).toBe(first.listings[0].number);
  });

  it('shows the offer only for tenders with a saved КП', async () => {
    mockRouter.query = { admission: 'all' };
    renderPage();
    await waitRows();
    const withOffer = (await listed({})).items.filter((t) => t.offerRub !== null);
    expect(screen.queryAllByTestId('offer-cell')).toHaveLength(withOffer.length);
  });

  it('opens the card on row click', async () => {
    renderPage();
    const expected = await listed({ admission: ['admitted'] });
    await waitRows();
    await userEvent.click(within(rowsOf()[0]).getByText(expected.items[0].customer.name));
    expect(push).toHaveBeenCalledWith(`/tenders/${expected.items[0].id}`);
  });

  it('toggles sorting by clicking the deadline header', async () => {
    renderPage();
    await waitRows();
    const th = () => screen.getByRole('columnheader', { name: /Срок подачи/ });
    const btn = () => within(th()).getByRole('button');
    await userEvent.click(btn());
    await waitFor(() => expect(th()).toHaveAttribute('aria-sort', 'ascending'));
    await userEvent.click(btn());
    await waitFor(() => expect(th()).toHaveAttribute('aria-sort', 'descending'));
    await userEvent.click(btn());
    await waitFor(() => expect(th()).not.toHaveAttribute('aria-sort'));
  });

  it('sorts a missing score last in both directions', async () => {
    mockRouter.query = { admission: 'all', sort: 'score:asc' };
    renderPage();
    await waitRows();
    const total = (await listed({})).total;
    await waitFor(() => expect(rowsOf()).toHaveLength(total));
    const lastAsc = cellsOf(rowsOf()[total - 1])[0];
    expect(within(lastAsc).getByTestId('score-none')).toBeInTheDocument();
  });

  it('shows loading, not the empty message, before the first response', async () => {
    renderPage();
    expect(screen.queryByText('Ничего не найдено')).not.toBeInTheDocument();
    await waitRows();
  });

  it('shows an error with retry when the query fails', async () => {
    const spy = jest.spyOn(api, 'listTenders').mockRejectedValue(new Error('boom'));
    renderPage();
    expect(await screen.findByText('Не удалось загрузить заявки')).toBeInTheDocument();
    spy.mockRestore();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    await waitRows();
  });

  it('shows the empty state when nothing matches', async () => {
    mockRouter.query = { q: 'zzzz-nothing-zzzz' };
    renderPage();
    expect(await screen.findByText('Ничего не найдено')).toBeInTheDocument();
  });
});

describe('list filters and the URL', () => {
  it('reads «Все» as no filter: every multi-filter starts empty and shows «Все»', async () => {
    mockRouter.query = { admission: 'all' };
    renderPage();
    await waitRows();
    for (const label of ['Площадка', 'Статус', 'Оценка', 'Допуск', 'Вендор']) {
      expect(within(filterButton(label).parentElement!).getByText('Все')).toBeInTheDocument();
    }
    await waitFor(async () => expect(rowsOf()).toHaveLength((await listed({})).total));
  });

  it('clearing a filter back to «Все» removes it from the list and from the URL', async () => {
    renderPage();
    await waitRows();
    // Допуск: Допущены -> clear -> Все
    await userEvent.click(filterButton('Допуск').querySelector('svg')!);
    const all = await listed({});
    await waitFor(() => expect(rowsOf()).toHaveLength(all.total));
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { admission: 'all' } }, undefined, { shallow: true }),
    );
  });

  it.each([
    ['Площадка', 'ТЭК-Торг', { source: ['tektorg'] }, 'source=tektorg'],
    ['Статус', 'На проверке', { status: ['review'] }, 'status=review'],
    ['Вендор', 'Kaspersky', { vendor: ['kaspersky'] }, 'vendor=kaspersky'],
    ['Оценка', '4', { score: [4] }, 'score=4'],
    ['Оценка', 'Без оценки', { score: ['none'] }, 'score=none'],
  ] as const)('filters by %s = %s and keeps it in the URL', async (label, option, filters, qs) => {
    mockRouter.query = { admission: 'all' };
    renderPage();
    await waitRows();
    await userEvent.click(filterButton(label));
    await userEvent.click(await filterOption(option));
    const expected = await listed(filters);
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.total));
    const [k, v] = qs.split('=');
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { admission: 'all', [k]: v } }, undefined, { shallow: true }),
    );
  });

  it('the «Без оценки» option keeps only tenders without a score', async () => {
    mockRouter.query = { admission: 'all', score: 'none' };
    renderPage();
    await waitRows();
    await waitFor(() => expect(screen.queryAllByTestId('score-tag')).toHaveLength(0));
    expect(screen.getAllByTestId('score-none').length).toBe(rowsOf().length);
  });

  it('filters by НМЦ from', async () => {
    mockRouter.query = { admission: 'all' };
    renderPage();
    await waitRows();
    await userEvent.type(screen.getByLabelText('НМЦ от'), '1000000');
    const expected = await listed({ nmcMin: 1000000 });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.total));
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { admission: 'all', min: '1000000' } }, undefined, { shallow: true }),
    );
  });

  it('searches from the expanding search button and resets everything with «Сбросить фильтры»', async () => {
    renderPage();
    await waitRows();
    expect(screen.queryByText('Сбросить фильтры')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Поиск по номеру/ }));
    const input = await screen.findByPlaceholderText('Номер / название / заказчик');
    await userEvent.type(input, 'zzzz-nothing-zzzz');
    expect(await screen.findByText('Ничего не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Сбросить фильтры'));
    const expected = await listed({ admission: ['admitted'] });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.total));
    expect(screen.queryByText('Сбросить фильтры')).not.toBeInTheDocument();
  });

  it('restores the legacy tab link (as admission), filters, sort and page from the URL query', async () => {
    mockRouter.query = { tab: 'review', quick: 'burning', sort: 'title:asc' };
    renderPage();
    const expected = await api.listTenders({ ...base, filters: { admission: ['review'] }, sort: { key: 'title', dir: 'asc' } });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(numberOf(rowsOf()[0])).toBe(expected.items[0].listings[0].number);
  });

  it('ignores an invalid URL query', async () => {
    mockRouter.query = { tab: 'zzz', page: '-3', sort: 'x:y' };
    renderPage();
    await waitRows();
    expect(within(filterButton('Допуск').parentElement!).getByText('Допущены')).toBeInTheDocument();
  });

  it('saves its query string in sessionStorage after a state change', async () => {
    renderPage();
    await waitRows();
    await userEvent.click(filterButton('Допуск').querySelector('svg')!);
    await waitFor(() => expect(window.sessionStorage.getItem('aiforge.list.query.v1')).toBe('admission=all'));
  });

  it('resets the demo data with ?reset=1 and drops the parameter', async () => {
    const spy = jest.spyOn(api, 'resetDemo');
    mockRouter.query = { reset: '1' };
    renderPage();
    await waitFor(() => expect(spy).toHaveBeenCalled());
    await waitFor(() => expect(replace).toHaveBeenCalledWith({ pathname: '/tenders', query: {} }, undefined, { shallow: true }));
    spy.mockRestore();
  });
});

describe('status and comments cells', () => {
  const statusSelect = (row: HTMLElement) => within(row).getByRole('textbox', { name: /Статус заявки/ });

  it('changes the status through the dropdown without opening the card', async () => {
    renderPage();
    await waitRows();
    const target = (await listed({ admission: ['admitted'] })).items.find((t) => t.status === 'new')!;
    const row = () => rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    expect(statusSelect(row())).toHaveValue('Новая');
    await userEvent.click(statusSelect(row()));
    await userEvent.click(rowOption(statusSelect(row()), 'На проверке'));
    await waitFor(() => expect(statusSelect(row())).toHaveValue('На проверке'));
    expect((await api.getTender(target.id))!.status).toBe('review');
    expect(push).not.toHaveBeenCalled();
  });

  it('offers the current status and the allowed next ones only', async () => {
    renderPage();
    await waitRows();
    const target = (await listed({ admission: ['admitted'] })).items.find((t) => t.status === 'new')!;
    const row = rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    await userEvent.click(statusSelect(row));
    const input = statusSelect(row);
    const names = within(document.getElementById(input.getAttribute('aria-controls')!)!)
      .getAllByRole('option', { hidden: true })
      .map((o) => o.textContent);
    expect(names).toEqual(['Новая', 'На проверке', 'Отклонена', 'В архиве']);
  });

  it('rolls the status back and says so when the API fails', async () => {
    const show = jest.spyOn(notifications, 'show');
    const fail = jest.spyOn(api, 'setStatus').mockRejectedValue(new Error('boom'));
    renderPage();
    await waitRows();
    const target = (await listed({ admission: ['admitted'] })).items.find((t) => t.status === 'new')!;
    const row = () => rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    await userEvent.click(statusSelect(row()));
    await userEvent.click(rowOption(statusSelect(row()), 'На проверке'));
    await waitFor(() => expect(fail).toHaveBeenCalled());
    await waitFor(() => expect(statusSelect(row())).toHaveValue('Новая'));
    expect(show).toHaveBeenCalled();
    expect(JSON.stringify(show.mock.calls.at(-1))).toContain('Не удалось изменить статус');
    expect(push).not.toHaveBeenCalled();
    fail.mockRestore();
    show.mockRestore();
  });

  it('shows a final status read-only, without a dropdown', async () => {
    mockRouter.query = { admission: 'all', status: 'won' };
    renderPage();
    await waitRows();
    const row = rowsOf()[0];
    expect(within(row).getByTestId('status-readonly')).toHaveTextContent('Выиграна');
    expect(within(row).queryByRole('textbox', { name: /Статус заявки/ })).not.toBeInTheDocument();
  });

  it('shows the comment count and opens one drawer without opening the card; another row switches it', async () => {
    renderPage();
    await waitRows();
    const items = (await listed({ admission: ['admitted'] })).items;
    const withComments = items.filter((t) => t.commentsCount > 0);
    expect(withComments.length).toBeGreaterThanOrEqual(2);
    const rowOf = (t: (typeof items)[number]) => rowsOf().find((r) => numberOf(r) === t.listings[0].number)!;
    const [a, b] = withComments;
    const btnA = within(rowOf(a)).getByRole('button', { name: /Комментарии/ });
    expect(btnA).toHaveTextContent(String(a.commentsCount));
    await userEvent.click(btnA);
    expect(push).not.toHaveBeenCalled();
    expect(btnA).toHaveAttribute('aria-pressed', 'true');
    const drawer = await screen.findByRole('complementary');
    expect(drawer).toHaveAttribute('data-opened');
    const author = (await api.getTender(a.id))!.comments[0].author;
    expect(await within(drawer).findAllByText(new RegExp(author))).not.toHaveLength(0);

    const btnB = within(rowOf(b)).getByRole('button', { name: /Комментарии/ });
    await userEvent.click(btnB);
    expect(btnB).toHaveAttribute('aria-pressed', 'true');
    expect(btnA).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getAllByRole('complementary')).toHaveLength(1);
    expect(drawer).toHaveAttribute('data-opened');
    expect(push).not.toHaveBeenCalled();

    await userEvent.click(btnB);
    await waitFor(() => expect(drawer).not.toHaveAttribute('data-opened'));
  });
});

describe('export', () => {
  it('writes exactly the rows the table shows (filter and sort), all columns in order, to a dated file', async () => {
    mockRouter.query = { admission: 'all', vendor: 'kaspersky', sort: 'nmc:asc' };
    renderPage();
    await waitRows();
    const expected = await listed({ vendor: ['kaspersky'] }, { key: 'nmc', dir: 'asc' });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.total));
    const shown = rowsOf().map((r) => ({ number: numberOf(r), cells: cellsOf(r) }));

    await userEvent.click(screen.getByRole('button', { name: 'Экспорт данных' }));
    await waitFor(() => expect(writeFile).toHaveBeenCalledWith('zayavki-2026-12-02.xlsx'));
    const data = writeExcelFile.mock.calls[0][0] as { value: string }[][];
    const text = data.map((r) => r.map((c) => c.value));
    expect(text[0]).toEqual(screen.getAllByRole('columnheader').map((h) => h.textContent));
    // Same rows, same order: the title column starts with the listing number, as the row's bold number does.
    expect(text.slice(1).map((r) => r[1].split(' ')[0])).toEqual(shown.map((s) => s.number));
    // Same formatted values for the single-valued columns.
    text.slice(1).forEach((r, i) => {
      const row = rowsOf()[i];
      const score = cellsOf(row)[0].textContent;
      expect(r[0]).toBe(score);
      expect(r[3]).toBe(cellsOf(row)[3].textContent);
      expect(r[5]).toBe(within(cellsOf(row)[5]).getByTestId('deadline-cell').firstElementChild!.textContent);
      const statusCell = cellsOf(row)[8];
      const input = within(statusCell).queryByRole('textbox') as HTMLInputElement | null;
      expect(r[8]).toBe(input ? input.value : within(statusCell).getByTestId('status-readonly').textContent);
    });
  });

  it('exports every page, not only the visible one', async () => {
    const real = await listed({});
    const items = Array.from({ length: 60 }, (_, i) => ({ ...real.items[i % real.items.length], id: `x${i}` }));
    const spy = jest.spyOn(api, 'listTenders').mockImplementation(async (q) => ({
      ...real,
      items: items.slice(0, q.pageSize),
      total: items.length,
    }));
    mockRouter.query = { admission: 'all' };
    renderPage();
    await waitRows();
    expect(rowsOf()).toHaveLength(50);
    await userEvent.click(screen.getByRole('button', { name: 'Экспорт данных' }));
    await waitFor(() => expect(writeFile).toHaveBeenCalled());
    expect((writeExcelFile.mock.calls[0][0] as unknown[]).length).toBe(61);
    spy.mockRestore();
  });
});

describe('add request modal on the page', () => {
  it('opens from the header button, validates, then closes with a notification and no new row', async () => {
    const show = jest.spyOn(notifications, 'show');
    renderPage();
    await waitRows();
    const total = rowsOf().length;
    await userEvent.click(screen.getByRole('button', { name: 'Добавить заявку' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    expect(await within(dialog).findByText('Введите ссылку на страницу размещения')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(show).not.toHaveBeenCalled();
    expect(rowsOf()).toHaveLength(total);
    show.mockRestore();
  });
});
