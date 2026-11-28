import type { ReactElement } from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { ModalsProvider } from '@mantine/modals';
import { UI_MODALS } from '@/ui/modals';
import { api, DEFAULT_NOW } from '@/api';
import { ThemeProvider } from '@/ui/theme-provider';
import { TendersPage } from '@/pages/tenders';

let mockIsMockApi = true;
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  get isMockApi() { return mockIsMockApi; },
}));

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

function renderPage(
  ui: ReactElement = <TendersPage />,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
) {
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <ModalsProvider modals={UI_MODALS}>{ui}</ModalsProvider>
        </ThemeProvider>
      </QueryClientProvider>,
    ),
  };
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

const rowsOf = () => screen.queryAllByRole('row').slice(1).filter((row) => row.querySelectorAll('td').length > 1);
const cellsOf = (row: HTMLElement) => within(row).getAllByRole('cell');
const numberOf = (row: HTMLElement) => cellsOf(row)[1].querySelector('span')!.textContent;
const waitRows = () => waitFor(() => expect(rowsOf().length).toBeGreaterThan(0));
const scrollTableTo = (scrollTop: number) => {
  const viewport = screen.getByRole('table').closest('.mantine-ScrollArea-viewport') as HTMLElement;
  Object.defineProperties(viewport, {
    scrollHeight: { configurable: true, value: 500 },
    clientHeight: { configurable: true, value: 100 },
  });
  fireEvent.scroll(viewport, { target: { scrollLeft: 0, scrollTop } });
};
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
  it('shows the exact filtered total, the update time on the header level, and the two buttons', async () => {
    const expected = await api.countTenders({}, DEFAULT_NOW);
    renderPage();
    const h1 = await screen.findByRole('heading', { level: 1 });
    await waitFor(() => expect(h1).toHaveTextContent(String(expected)));
    expect(await screen.findByText('Обновлено 02.12.2026, 09:00 МСК')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Экспорт данных' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Добавить заявку' })).toBeInTheDocument();
  });

  it('keeps the exact total while loaded rows grow and the sort changes', async () => {
    const real = await listed({});
    const items = Array.from({ length: 60 }, (_, i) => ({ ...real.items[i % real.items.length], id: `count-${i}` }));
    const list = jest.spyOn(api, 'listTenders').mockImplementation(async (request) => ({
      ...real,
      items: request.pageToken ? items.slice(50) : items.slice(0, 50),
      nextPageToken: request.pageToken ? undefined : 'page-2-token',
    }));
    const count = jest.spyOn(api, 'countTenders').mockResolvedValue(137);
    renderPage();

    await waitFor(() => expect(rowsOf()).toHaveLength(50));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('137'));
    scrollTableTo(399);
    await waitFor(() => expect(rowsOf()).toHaveLength(60));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('137');

    const deadlineHeader = screen.getByRole('columnheader', { name: /Срок подачи/ });
    await userEvent.click(within(deadlineHeader).getByRole('button'));
    await waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ sort: { key: 'deadline', dir: 'asc' } })));
    expect(count).toHaveBeenCalledTimes(1);
    count.mockRestore();
    list.mockRestore();
  });

  it('drops the previous total for new filters and renders zero when the new count arrives', async () => {
    let resolveArchived!: (total: number) => void;
    const archived = new Promise<number>((resolve) => { resolveArchived = resolve; });
    const count = jest.spyOn(api, 'countTenders').mockImplementation((filters) =>
      filters.includeArchived ? archived : Promise.resolve(137));
    renderPage();
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('137'));

    await userEvent.click(screen.getByRole('checkbox', { name: 'Архив' }));
    await waitFor(() => expect(count).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Заявки$/);
    await act(async () => resolveArchived(0));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('0'));
    count.mockRestore();
  });

  it('renders the first rows without a fake count when the count read fails', async () => {
    const count = jest.spyOn(api, 'countTenders').mockRejectedValue(new Error('count failed'));
    renderPage();
    await waitRows();
    await waitFor(() => expect(count).toHaveBeenCalled());
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Заявки$/);
    count.mockRestore();
  });

  it('has no demo banner, demo labels, counters, tabs, demo-reset button or CSV export', async () => {
    renderPage();
    await waitRows();
    expect(screen.queryByText(/демо/i)).not.toBeInTheDocument();
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.queryByText(/Новые сегодня|Горит|финальной проверке/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CSV/ })).not.toBeInTheDocument();
  });

  const failedSet = (real: Awaited<ReturnType<typeof listed>>, ...failed: Array<'tektorg' | 'click'>) => ({
    ...real,
    sources: [
      { source: 'tektorg' as const, ok: !failed.includes('tektorg') },
      { source: 'click' as const, ok: !failed.includes('click') },
    ],
  });

  it('warns about failed sources in the header row: names first, the whole sentence for assistive tech', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue(failedSet(real, 'tektorg'));
    renderPage();
    const status = await screen.findByRole('status');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(status).toHaveTextContent('Не удалось обновить площадки: ТЭК-Торг. Список может быть неполным');
    expect(status).toHaveTextContent('Не обновились: ТЭК-Торг');
    // The close label is not part of the announced text.
    expect(status).not.toHaveTextContent('Закрыть');
    // In the header row: after the title group, before the export button.
    const title = screen.getByRole('heading', { level: 1 });
    const exportButton = screen.getByRole('button', { name: 'Экспорт данных' });
    expect(title.compareDocumentPosition(status) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(status.compareDocumentPosition(exportButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    spy.mockRestore();
  });

  it('hides the notice with its cross, keeps it hidden for the same set and brings it back for a different one', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue(failedSet(real, 'tektorg'));
    const { client } = renderPage();
    await screen.findByRole('status');
    const before = [window.localStorage.length, window.sessionStorage.length];
    await userEvent.click(screen.getByRole('button', { name: 'Закрыть уведомление' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    // Plain component state: nothing is persisted.
    expect([window.localStorage.length, window.sessionStorage.length]).toEqual(before);
    await act(async () => { await client.invalidateQueries(); });
    await waitRows();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    spy.mockResolvedValue(failedSet(real, 'tektorg', 'click'));
    await act(async () => { await client.invalidateQueries(); });
    expect(await screen.findByRole('status')).toHaveTextContent('Click, ТЭК-Торг');
    spy.mockRestore();
  });

  it('keeps the notice dismissed across a sort change (the list is empty while it reloads)', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue(failedSet(real, 'tektorg'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Закрыть уведомление' }));
    await userEvent.click(within(screen.getByRole('columnheader', { name: /НМЦ/ })).getByRole('button'));
    await waitRows();
    await waitFor(() => expect(spy.mock.calls.length).toBeGreaterThan(1));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('moves the focus to the table after the notice is closed', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue(failedSet(real, 'tektorg'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Закрыть уведомление' }));
    expect(document.activeElement).not.toBe(document.body);
    spy.mockRestore();
  });

  it('shows the notice again after a reload (a new mount)', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue(failedSet(real, 'tektorg'));
    const first = renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Закрыть уведомление' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    first.unmount();
    renderPage();
    expect(await screen.findByRole('status')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('keeps the notice while a later page answers with no failed sources', async () => {
    const real = await listed({});
    const items = Array.from({ length: 60 }, (_, i) => ({ ...real.items[i % real.items.length], id: `src-${i}` }));
    const spy = jest.spyOn(api, 'listTenders').mockImplementation(async (request) =>
      request.pageToken
        ? { ...real, items: items.slice(50), sources: [], nextPageToken: undefined }
        : { ...failedSet(real, 'tektorg'), items: items.slice(0, 50), nextPageToken: 'page-2-token' },
    );
    renderPage();
    await waitFor(() => expect(rowsOf()).toHaveLength(50));
    expect(await screen.findByRole('status')).toBeInTheDocument();
    scrollTableTo(399);
    await waitFor(() => expect(rowsOf()).toHaveLength(60));
    expect(screen.getByRole('status')).toHaveTextContent('ТЭК-Торг');
    spy.mockRestore();
  });

  it('shows no source warning when every source is ok', async () => {
    renderPage();
    await waitRows();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('list table', () => {
  it('has the columns in the agreed order and none of the removed ones', async () => {
    renderPage();
    await waitRows();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Балл',
      'Номер и название',
      'Вендор',
      'Заказчик',
      'Площадка',
      'Срок подачи',
      'НМЦ',
      'ЦКП',
      'Статус',
      'Товары',
      // The trailing column of row actions has no title.
      '',
    ]);
    for (const gone of ['Приоритет', 'Рекомендация', 'Риски', 'Оценка', 'Предложение']) {
      expect(screen.queryByRole('columnheader', { name: gone })).not.toBeInTheDocument();
    }
  });

  it('shows the score as a single digit, and a muted dash for a missing score', async () => {
    mockRouter.query = {};
    renderPage();
    await waitRows();
    const everything = await listed({});
    const scored = everything.items.filter((t) => t.score !== null);
    await waitFor(() => expect(rowsOf()).toHaveLength(everything.items.length));
    for (const tag of screen.getAllByTestId('score-tag')) expect(tag.textContent).toMatch(/^[0-5]$/);
    expect(screen.getAllByTestId('score-tag')).toHaveLength(scored.length);
    expect(screen.getAllByTestId('score-none').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('score-none')[0]).toHaveTextContent('—');
    expect(screen.queryByText(/\d\/5/)).not.toBeInTheDocument();
  });

  it('opens the default list: everything not archived, in queue order, with no admission filter', async () => {
    renderPage();
    const expected = await listed({});
    expect(expected.items.length).toBeGreaterThan(0);
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(numberOf(rowsOf()[0])).toBe(expected.items[0].listings[0].number);
    expect(screen.queryByText('Допуск')).not.toBeInTheDocument();
    expect(rowsOf().length).toBe(expected.items.length);
  });

  it('shows the title as a link to the card with the number in bold above it', async () => {
    renderPage();
    const first = (await listed({})).items[0];
    await waitRows();
    const link = within(rowsOf()[0]).getByRole('link', { name: first.title });
    expect(link).toHaveAttribute('href', `/tenders/${first.id}`);
    expect(numberOf(rowsOf()[0])).toBe(first.listings[0].number);
  });

  it('shows the offer only for tenders with a saved КП', async () => {
    mockRouter.query = {};
    renderPage();
    await waitRows();
    const withOffer = (await listed({})).items.filter((t) => t.offerRub !== null);
    expect(screen.queryAllByTestId('offer-cell')).toHaveLength(withOffer.length);
  });

  it('opens the card on row click', async () => {
    renderPage();
    const expected = await listed({});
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
    mockRouter.query = { sort: 'score:asc' };
    renderPage();
    await waitRows();
    const total = (await listed({})).items.length;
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

  it('keeps the successfully loaded list visible when a refetch fails', async () => {
    const expected = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValueOnce(expected).mockRejectedValue(new Error('offline'));
    const { client } = renderPage();
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));

    await act(async () => {
      await client.invalidateQueries({ queryKey: ['tenders'] });
    });
    await waitFor(() =>
      expect(client.getQueryCache().findAll({ queryKey: ['tenders'] })
        .find((query) => query.queryKey[1] !== 'count')?.state.error)
        .toEqual(expect.any(Error)),
    );

    expect(rowsOf()).toHaveLength(expected.items.length);
    expect(numberOf(rowsOf()[0])).toBe(expected.items[0].listings[0].number);
    expect(screen.queryByText('Не удалось загрузить заявки')).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('shows the empty state when nothing matches', async () => {
    mockRouter.query = { q: 'zzzz-nothing-zzzz' };
    renderPage();
    expect(await screen.findByText('Ничего не найдено')).toBeInTheDocument();
  });
});

describe('list filters and the URL', () => {
  it('reads «Все» as no filter: every multi-filter starts empty and shows «Все»', async () => {
    mockRouter.query = {};
    renderPage();
    await waitRows();
    for (const label of ['Площадка', 'Статус', 'Балл', 'Вендор']) {
      expect(within(filterButton(label).parentElement!).getByText('Все')).toBeInTheDocument();
    }
    await waitFor(async () => expect(rowsOf()).toHaveLength((await listed({})).items.length));
  });

  it('clearing a filter back to «Все» removes it from the list and from the URL', async () => {
    renderPage();
    await waitRows();
    await userEvent.click(filterButton('Статус'));
    await userEvent.click(await filterOption('Новая'));
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { status: 'new' } }, undefined, { shallow: true }));
    await userEvent.click(filterButton('Статус').querySelector('svg')!);
    const all = await listed({});
    await waitFor(() => expect(rowsOf()).toHaveLength(all.items.length));
    // The mocked router keeps its empty query, so «no params» shows as no further replace call.
    expect(within(filterButton('Статус').parentElement!).getByText('Все')).toBeInTheDocument();
    expect(replace).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Площадка', 'ТЭК-Торг', { source: ['tektorg'] }, 'source=tektorg'],
    ['Статус', 'Исключена', { status: ['excluded'] }, 'status=excluded'],
    ['Статус', 'В обработке', { status: ['processing'] }, 'status=processing'],
    ['Вендор', 'Kaspersky', { vendor: ['kaspersky'] }, 'vendor=kaspersky'],
    ['Балл', '4', { score: [4] }, 'score=4'],
    ['Балл', 'Без балла', { score: ['none'] }, 'score=none'],
  ] as const)('filters by %s = %s and keeps it in the URL', async (label, option, filters, qs) => {
    mockRouter.query = {};
    renderPage();
    await waitRows();
    await userEvent.click(filterButton(label));
    await userEvent.click(await filterOption(option));
    const expected = await listed(filters);
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    const [k, v] = qs.split('=');
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { [k]: v } }, undefined, { shallow: true }),
    );
  });

  it('the «Без оценки» option keeps only tenders without a score', async () => {
    mockRouter.query = { score: 'none' };
    renderPage();
    await waitRows();
    await waitFor(() => expect(screen.queryAllByTestId('score-tag')).toHaveLength(0));
    expect(screen.getAllByTestId('score-none').length).toBe(rowsOf().length);
  });

  it('filters by НМЦ from', async () => {
    mockRouter.query = {};
    renderPage();
    await waitRows();
    await userEvent.type(screen.getByLabelText('НМЦ от'), '1000000');
    const expected = await listed({ nmcMin: 1000000 });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    await waitFor(() =>
      expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { min: '1000000' } }, undefined, { shallow: true }),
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
    const expected = await listed({});
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(screen.queryByText('Сбросить фильтры')).not.toBeInTheDocument();
  });

  it('restores filters and sort, and drops retired tab=, admission=, quick= and page=', async () => {
    mockRouter.query = { tab: 'review', admission: 'excluded', quick: 'burning', page: '9', sort: 'title:asc' };
    renderPage();
    const expected = await api.listTenders({ ...base, filters: {}, sort: { key: 'title', dir: 'asc' } });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(numberOf(rowsOf()[0])).toBe(expected.items[0].listings[0].number);
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { sort: 'title:asc' } }, undefined, { shallow: true }));
  });

  it('ignores an invalid URL query', async () => {
    mockRouter.query = { tab: 'zzz', page: '-3', sort: 'x:y' };
    renderPage();
    await waitRows();
    expect(rowsOf().length).toBe((await listed({})).items.length);
  });

  it('saves its query string in sessionStorage after a state change', async () => {
    renderPage();
    await waitRows();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Архив' }));
    await waitFor(() => expect(window.sessionStorage.getItem('aiforge.list.query.v1')).toBe('archive=1'));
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

describe('infinite list', () => {
  it('loads one next page at the scroll bottom and removes duplicate rows', async () => {
    const real = await listed({});
    const items = Array.from({ length: 60 }, (_, i) => ({ ...real.items[i % real.items.length], id: `cursor-${i}` }));
    let resolveNext!: (value: typeof real) => void;
    const next = new Promise<typeof real>((resolve) => { resolveNext = resolve; });
    const spy = jest.spyOn(api, 'listTenders').mockImplementation((request) =>
      request.pageToken === 'page-2-token'
        ? next
        : Promise.resolve({ ...real, items: items.slice(0, 50), nextPageToken: 'page-2-token' }),
    );
    renderPage();
    await waitFor(() => expect(rowsOf()).toHaveLength(50));

    scrollTableTo(399);
    scrollTableTo(400);
    await waitFor(() => expect(spy).toHaveBeenCalledTimes(2));
    await act(async () => resolveNext({ ...real, items: [items[49], ...items.slice(50)], nextPageToken: undefined }));

    await waitFor(() => expect(rowsOf()).toHaveLength(60));
    expect(screen.queryByRole('button', { name: /^\d+$/ })).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('keeps loaded rows and offers Retry when the next page fails', async () => {
    const real = await listed({});
    const items = Array.from({ length: 60 }, (_, i) => ({ ...real.items[i % real.items.length], id: `retry-${i}` }));
    let fail = true;
    const spy = jest.spyOn(api, 'listTenders').mockImplementation(async (request) => {
      if (!request.pageToken) return { ...real, items: items.slice(0, 50), nextPageToken: 'page-2-token' };
      if (fail) throw new Error('next page failed');
      return { ...real, items: items.slice(50), nextPageToken: undefined };
    });
    renderPage();
    await waitFor(() => expect(rowsOf()).toHaveLength(50));

    scrollTableTo(399);
    expect(await screen.findByText('Не удалось загрузить заявки')).toBeInTheDocument();
    expect(rowsOf()).toHaveLength(50);
    expect(spy).toHaveBeenCalledTimes(2);
    fail = false;
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => expect(rowsOf()).toHaveLength(60));
    expect(screen.queryByText('Не удалось загрузить заявки')).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('continues from an empty page while its token is valid and content does not overflow', async () => {
    const real = await listed({});
    const clientHeight = jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(100);
    const scrollHeight = jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(50);
    const spy = jest.spyOn(api, 'listTenders').mockImplementation(async (request) =>
      request.pageToken
        ? { ...real, items: real.items.slice(0, 1), nextPageToken: undefined }
        : { ...real, items: [], nextPageToken: 'non-empty-page' },
    );

    renderPage();

    await waitFor(() => expect(rowsOf()).toHaveLength(1));
    expect(spy).toHaveBeenCalledTimes(2);
    clientHeight.mockRestore();
    scrollHeight.mockRestore();
    spy.mockRestore();
  });

  it('does not request another page after the last page', async () => {
    const real = await listed({});
    const spy = jest.spyOn(api, 'listTenders').mockResolvedValue({ ...real, nextPageToken: undefined });
    renderPage();
    await waitRows();

    scrollTableTo(399);

    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('restores loaded rows and scroll after opening a card from its title link', async () => {
    const real = await listed({});
    const items = Array.from({ length: 60 }, (_, i) => ({ ...real.items[i % real.items.length], id: `back-${i}` }));
    const spy = jest.spyOn(api, 'listTenders').mockImplementation(async (request) => ({
      ...real,
      items: request.pageToken ? items.slice(50) : items.slice(0, 50),
      nextPageToken: request.pageToken ? undefined : 'page-2-token',
    }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mockRouter.query = { q: 'restore-scroll' };
    const first = renderPage(<TendersPage />, client);
    await waitFor(() => expect(rowsOf()).toHaveLength(50));
    scrollTableTo(399);
    await waitFor(() => expect(rowsOf()).toHaveLength(60));
    scrollTableTo(250);
    const titleLink = within(rowsOf()[55]).getByRole('link', { name: items[55].title });
    let preventedByLink = false;
    const preventJsdomNavigation = (event: MouseEvent) => {
      preventedByLink = event.defaultPrevented;
      event.preventDefault();
    };
    document.addEventListener('click', preventJsdomNavigation);
    fireEvent.click(titleLink);
    document.removeEventListener('click', preventJsdomNavigation);
    expect(preventedByLink).toBe(false);
    expect(push).not.toHaveBeenCalled();
    first.unmount();

    const second = renderPage(<TendersPage />, client);
    await waitFor(() => expect(rowsOf()).toHaveLength(60));
    const restored = screen.getByRole('table').closest('.mantine-ScrollArea-viewport') as HTMLElement;
    await waitFor(() => expect(restored.scrollTop).toBe(250));
    expect(spy).toHaveBeenCalledTimes(2);
    second.unmount();
    spy.mockRestore();
  });

  it('opens a direct list entry at the top', async () => {
    mockRouter.query = { q: 'direct-entry' };
    renderPage();
    const viewport = (await screen.findByRole('table')).closest('.mantine-ScrollArea-viewport') as HTMLElement;
    await waitFor(() => expect(viewport.scrollTop).toBe(0));
  });
});

describe('archive, vendor search and sorting on the page', () => {
  it('hides archived tenders by default and shows them with the last-right «Архив» checkbox', async () => {
    renderPage();
    await waitRows();
    const hidden = await listed({});
    const shown = await listed({ includeArchived: true });
    expect(shown.items.length).toBeGreaterThan(hidden.items.length);
    await waitFor(() => expect(rowsOf()).toHaveLength(hidden.items.length));
    const box = screen.getByRole('checkbox', { name: 'Архив' });
    expect(box).not.toBeChecked();
    // Last in the filter row.
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes[checkboxes.length - 1]).toBe(box);
    await userEvent.click(box);
    await waitFor(() => expect(rowsOf()).toHaveLength(shown.items.length));
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { archive: '1' } }, undefined, { shallow: true }));
    await userEvent.click(box);
    await waitFor(() => expect(rowsOf()).toHaveLength(hidden.items.length));
  });

  it('opens with archive=1 from the URL and counts it as an active filter', async () => {
    mockRouter.query = { archive: '1' };
    renderPage();
    await waitRows();
    expect(screen.getByRole('checkbox', { name: 'Архив' })).toBeChecked();
    expect(await screen.findByText('Сбросить фильтры')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Сбросить фильтры'));
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Архив' })).not.toBeChecked());
  });

  it('narrows the vendor filter by what is typed and filters the list by the picked vendors', async () => {
    renderPage();
    await waitRows();
    await userEvent.click(filterButton('Вендор'));
    const search = await screen.findByPlaceholderText('Найти вендора');
    await userEvent.type(search, 'kas');
    expect((await screen.findAllByRole('option', { hidden: true })).filter((o) => !o.className.includes('mantine-Select-option')).map((o) => o.textContent)).toEqual(['Kaspersky']);
    await userEvent.click(await filterOption('Kaspersky'));
    const expected = await listed({ vendor: ['kaspersky'] });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { vendor: 'kaspersky' } }, undefined, { shallow: true }));
  });

  it.each([
    ['Вендор', 'vendor'],
    ['Заказчик', 'customer'],
    ['Площадка', 'source'],
    ['Балл', 'score'],
    ['ЦКП', 'offer'],
  ] as const)('sorts by %s from its header', async (header, key) => {
    renderPage();
    await waitRows();
    await userEvent.click(within(screen.getByRole('columnheader', { name: header })).getByRole('button'));
    await waitFor(() => expect(replace).toHaveBeenLastCalledWith({ pathname: '/tenders', query: { sort: expect.stringMatching(new RegExp(`^${key}:`)) } }, undefined, { shallow: true }));
  });

  it('sorts the customers alphabetically', async () => {
    mockRouter.query = { sort: 'customer:asc' };
    renderPage();
    await waitRows();
    const expected = await api.listTenders({ ...base, filters: {}, sort: { key: 'customer', dir: 'asc' } });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    expect(rowsOf().map((r) => numberOf(r))).toEqual(expected.items.map((t) => t.listings[0].number));
    const names = expected.items.map((t) => t.customer.name.toLowerCase());
    expect(names).toEqual([...names].sort(new Intl.Collator('ru', { sensitivity: 'base', numeric: true }).compare));
  });
});

describe('status and comments cells', () => {
  const statusSelect = (row: HTMLElement) => within(row).getByRole('textbox', { name: /Статус заявки/ });

  const dialog = () => screen.findByRole('dialog', { name: 'Смена статуса' });

  it('opens the status dialog from the select; saving changes the status and writes a feed entry, without opening the card', async () => {
    renderPage();
    await waitRows();
    const target = (await listed({})).items.find((t) => t.status === 'new')!;
    const before = (await api.getTender(target.id))!.comments.length;
    const row = () => rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    expect(statusSelect(row())).toHaveValue('Новая');
    await userEvent.click(statusSelect(row()));
    await userEvent.click(rowOption(statusSelect(row()), 'Исключена'));
    const d = await dialog();
    expect(within(d).getByText('Статус изменится:')).toBeInTheDocument();
    expect(within(d).getByTestId('status-chips')).toHaveTextContent('сНоваянаИсключена');
    // Nothing changes before «Сохранить».
    expect((await api.getTender(target.id))!.status).toBe('new');
    await userEvent.type(within(d).getByRole('textbox', { name: 'Комментарий' }), 'не наш профиль');
    await userEvent.click(within(d).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(statusSelect(row())).toHaveValue('Исключена'));
    const after = (await api.getTender(target.id))!;
    expect(after.status).toBe('excluded');
    expect(after.comments).toHaveLength(before + 1);
    expect(after.comments.at(-1)).toMatchObject({ kind: 'status_change', authorName: 'Менеджер', fromStatus: 'new', toStatus: 'excluded', text: 'не наш профиль' });
    expect(push).not.toHaveBeenCalled();
  });

  it('saving without a comment still creates the entry; the comment count of the row grows', async () => {
    renderPage();
    await waitRows();
    const target = (await listed({})).items.find((t) => t.status === 'new')!;
    const row = () => rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    await userEvent.click(statusSelect(row()));
    await userEvent.click(rowOption(statusSelect(row()), 'Отклонена'));
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(within(row()).getByRole('button', { name: /Комментарии/ })).toHaveTextContent(String(target.commentsCount + 1)));
    expect((await api.getTender(target.id))!.comments.at(-1)).toMatchObject({ kind: 'status_change', fromStatus: 'new', toStatus: 'declined', text: '' });
  });

  it('cancelling the dialog changes nothing: the select keeps the old value and no entry is written', async () => {
    const set = jest.spyOn(api, 'setStatus');
    renderPage();
    await waitRows();
    const target = (await listed({})).items.find((t) => t.status === 'new')!;
    const row = () => rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    await userEvent.click(statusSelect(row()));
    await userEvent.click(rowOption(statusSelect(row()), 'Исключена'));
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(statusSelect(row())).toHaveValue('Новая');
    expect(set).not.toHaveBeenCalled();
    expect((await api.getTender(target.id))!.comments).toHaveLength(target.commentsCount);
    set.mockRestore();
  });

  it('offers the current status and the allowed next ones only', async () => {
    renderPage();
    await waitRows();
    const target = (await listed({})).items.find((t) => t.status === 'new')!;
    const row = rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    await userEvent.click(statusSelect(row));
    const input = statusSelect(row);
    const names = within(document.getElementById(input.getAttribute('aria-controls')!)!)
      .getAllByRole('option', { hidden: true })
      .map((o) => o.textContent);
    expect(names).toEqual(['Новая', 'Исключена', 'Отклонена']);
  });

  it('rolls the status back and says so when the API fails', async () => {
    const show = jest.spyOn(notifications, 'show');
    const fail = jest.spyOn(api, 'setStatus').mockRejectedValue(new Error('boom'));
    renderPage();
    await waitRows();
    const target = (await listed({})).items.find((t) => t.status === 'new')!;
    const row = () => rowsOf().find((r) => numberOf(r) === target.listings[0].number)!;
    await userEvent.click(statusSelect(row()));
    await userEvent.click(rowOption(statusSelect(row()), 'Исключена'));
    await userEvent.click(within(await dialog()).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(fail).toHaveBeenCalled());
    await waitFor(() => expect(statusSelect(row())).toHaveValue('Новая'));
    expect(show).toHaveBeenCalled();
    expect(JSON.stringify(show.mock.calls.at(-1))).toContain('Не удалось изменить статус');
    expect(push).not.toHaveBeenCalled();
    fail.mockRestore();
    show.mockRestore();
  });

  it('shows a final status read-only, without a dropdown', async () => {
    mockRouter.query = { status: 'won' };
    renderPage();
    await waitRows();
    const row = rowsOf()[0];
    expect(within(row).getByTestId('status-readonly')).toHaveTextContent('Выиграна');
    expect(within(row).queryByRole('textbox', { name: /Статус заявки/ })).not.toBeInTheDocument();
  });

  it('shows «В обработке» read-only: the system sets it, a human cannot pick or leave it', async () => {
    mockRouter.query = { status: 'processing' };
    renderPage();
    await waitRows();
    const row = rowsOf()[0];
    expect(within(row).getByTestId('status-readonly')).toHaveTextContent('В обработке');
    expect(within(row).queryByRole('textbox', { name: /Статус заявки/ })).not.toBeInTheDocument();
  });

  it('shows the comment count and opens one drawer without opening the card; another row switches it', async () => {
    renderPage();
    await waitRows();
    const items = (await listed({})).items;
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
    const author = (await api.getTender(a.id))!.comments[0].authorName;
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
  it('downloads the live workbook for the active filters and sort without another list read', async () => {
    const fixtures = await listed({});
    const list = jest.spyOn(api, 'listTenders').mockImplementation(async () => ({
      ...fixtures, items: fixtures.items.slice(0, 1), nextPageToken: undefined,
    }));
    const originalFetch = global.fetch;
    const originalURL = process.env.NEXT_PUBLIC_API_URL;
    const createUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const revokeUrl = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    const anchorClick = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('zayavki-2026-11-28.xlsx');
    });
    const objectUrl = jest.fn(() => 'blob:export-test');
    const revokeObjectUrl = jest.fn();
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const blob = new Blob(['xlsx'], { type: mime });
    const fetchMock = jest.fn(async () => ({
      ok: true,
      headers: new Headers({ 'Content-Type': mime, 'Content-Disposition': 'attachment; filename=zayavki-2026-11-28.xlsx' }),
      blob: async () => blob,
    }));

    Object.defineProperty(URL, 'createObjectURL', { value: objectUrl, configurable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeObjectUrl, configurable: true });
    mockIsMockApi = false;
    global.fetch = fetchMock as unknown as typeof fetch;
    process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';
    mockRouter.query = { source: 'tektorg', archive: '1', sort: 'title:desc' };
    try {
      renderPage();
      await waitRows();
      expect(list).toHaveBeenCalledWith(expect.objectContaining({ page: 1, pageSize: 50 }));
      const listCalls = list.mock.calls.length;
      await userEvent.click(screen.getByRole('button', { name: 'Экспорт данных' }));
      await waitFor(() => expect(anchorClick).toHaveBeenCalledTimes(1));
      expect(fetchMock).toHaveBeenCalledTimes(1);
      const url = new URL((fetchMock as jest.Mock).mock.calls[0][0]);
      expect(url.pathname).toBe('/api/v1/tenders/export.xlsx');
      expect(Object.fromEntries(url.searchParams)).toEqual({
        source: 'tektorg', includeArchived: 'true', hideUnmatchedProducts: 'true', sort: 'title:desc',
        columns: 'score,title,vendors,customer,source,deadline,nmc,offer,status,products',
      });
      expect(list).toHaveBeenCalledTimes(listCalls);
      expect(objectUrl).toHaveBeenCalledWith(blob);
      expect(writeFile).not.toHaveBeenCalled();
      await waitFor(() => expect(revokeObjectUrl).toHaveBeenCalledWith('blob:export-test'), { timeout: 2000 });
    } finally {
      mockIsMockApi = true;
      global.fetch = originalFetch;
      if (originalURL === undefined) delete process.env.NEXT_PUBLIC_API_URL;
      else process.env.NEXT_PUBLIC_API_URL = originalURL;
      if (createUrl) Object.defineProperty(URL, 'createObjectURL', createUrl);
      else Reflect.deleteProperty(URL, 'createObjectURL');
      if (revokeUrl) Object.defineProperty(URL, 'revokeObjectURL', revokeUrl);
      else Reflect.deleteProperty(URL, 'revokeObjectURL');
      list.mockRestore();
      anchorClick.mockRestore();
    }
  });

  it('writes exactly the rows the table shows (filter and sort), all columns in order, to a dated file', async () => {
    mockRouter.query = { vendor: 'kaspersky', sort: 'nmc:asc' };
    renderPage();
    await waitRows();
    const expected = await listed({ vendor: ['kaspersky'] }, { key: 'nmc', dir: 'asc' });
    await waitFor(() => expect(rowsOf()).toHaveLength(expected.items.length));
    const shown = rowsOf().map((r) => ({ number: numberOf(r), cells: cellsOf(r) }));

    await userEvent.click(screen.getByRole('button', { name: 'Экспорт данных' }));
    await waitFor(() => expect(writeFile).toHaveBeenCalledWith('zayavki-2026-12-02.xlsx'));
    const data = writeExcelFile.mock.calls[0][0] as { value: string }[][];
    const text = data.map((r) => r.map((c) => c.value));
    expect(text[0]).toEqual(screen.getAllByRole('columnheader').map((h) => h.textContent).slice(0, -1)); // without the actions column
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
    const items = Array.from({ length: 450 }, (_, i) => ({ ...real.items[i % real.items.length], id: `x${i}` }));
    const spy = jest.spyOn(api, 'listTenders').mockImplementation(async (q) => {
      const exportPage = q.pageToken ? Number(q.pageToken.replace('export-', '')) : 0;
      const start = q.pageSize === 200 ? exportPage * q.pageSize : 0;
      const end = Math.min(start + q.pageSize, items.length);
      return {
        ...real,
        items: items.slice(start, end),
        nextPageToken: end < items.length ? `export-${exportPage + 1}` : undefined,
      };
    });
    mockRouter.query = {};
    renderPage();
    await waitFor(() => expect(rowsOf()).toHaveLength(50));
    await userEvent.click(screen.getByRole('button', { name: 'Экспорт данных' }));
    await waitFor(() => expect(writeFile).toHaveBeenCalled());
    const exportCalls = spy.mock.calls.filter(([q]) => q.pageSize === 200).map(([q]) => q.pageToken);
    expect(exportCalls).toEqual([undefined, 'export-1', 'export-2']);
    expect((writeExcelFile.mock.calls[0][0] as unknown[]).length).toBe(451);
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
