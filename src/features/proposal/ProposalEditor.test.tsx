import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/api';
import { ru } from '@/i18n/ru';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/ui/theme-provider';
import { makeDetail } from '@/test/factory';
import type { ProposalDraft, TenderDetail } from '@/model/tender';
import { formatAmount } from './format';
import { ProposalEditor } from './ProposalEditor';
import { ProposalToolbar } from './ProposalToolbar';
import { useProposalDraft } from './useProposalDraft';

jest.mock('./generate/download', () => ({
  ...jest.requireActual('./generate/download'),
  downloadKp: jest.fn(async () => undefined),
}));
import { downloadKp } from './generate/download';

function renderUi(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrap = (el: ReactElement) => (
    <QueryClientProvider client={client}>
      <ThemeProvider>{el}</ThemeProvider>
    </QueryClientProvider>
  );
  const r = render(wrap(ui));
  return { ...r, rerender: (el: ReactElement) => r.rerender(wrap(el)) };
}

const system: ProposalDraft = {
  rows: [
    { id: 'r1', sku: 'KL-A', name: 'Альфа', qty: 2, priceRub: 1000, vatRate: 22 },
    { id: 'r2', sku: 'RG-B', name: 'Бета реестровое', qty: 1, priceRub: 500, vatRate: 0 }, // a legacy 0 is ignored: VAT is 22 %
  ],
  payment: 'prepay',
  deliveryDate: '2026-12-20',
  validUntil: '2026-12-31',
};

function Harness({ tender }: { tender: TenderDetail }) {
  const ctl = useProposalDraft(tender, { generateDelayMs: 0 });
  return (
    <>
      <ProposalToolbar ctl={ctl} />
      <ProposalEditor ctl={ctl} />
    </>
  );
}

const tender = (over: Partial<TenderDetail['proposal']> = {}) =>
  makeDetail({ id: 'tnd-x', proposal: { system, saved: null, ...over } });

/** The cells of a column are plain text until clicked: their accessible name is «column: value». */
const cells = (label: string) =>
  screen.getAllByLabelText(new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:`)) as HTMLElement[];
const skuOrder = () => cells('Артикул').map((el) => el.textContent);
const field = (label: string) => screen.getByRole('textbox', { name: label }) as HTMLInputElement;
/** Click the cell, type into the whole-cell field, confirm with Enter. */
async function edit(user: ReturnType<typeof userEvent.setup>, label: string, row: number, text: string) {
  await user.click(cells(label)[row]);
  const input = field(label);
  await user.clear(input);
  await user.type(input, `${text}{Enter}`);
}

beforeAll(() => {
  // jsdom has no scrollIntoView; Mantine's combobox calls it.
  Element.prototype.scrollIntoView = jest.fn();
});

afterEach(() => jest.restoreAllMocks());

describe('ProposalEditor', () => {
  it('shows the columns, the rows, 22 % VAT in every row and the totals row', () => {
    renderUi(<Harness tender={tender()} />);
    for (const h of ['Артикул', 'Наименование', 'Кол-во', 'Цена, руб.', 'Сумма, руб.', 'НДС, руб.']) {
      expect(screen.getByText(h)).toBeInTheDocument();
    }
    expect(screen.getByText('Альфа')).toBeInTheDocument();
    expect(screen.getByText('2 000,00')).toBeInTheDocument(); // sum of row 1
    expect(screen.getByText('360,66')).toBeInTheDocument(); // 2000 / 1.22 * 0.22
    expect(screen.getByText('90,16')).toBeInTheDocument(); // row 2, although its stored vatRate is 0
    expect(screen.getByText('450,82')).toBeInTheDocument(); // VAT total
    expect(screen.queryByText('Без НДС')).not.toBeInTheDocument();
    expect(screen.getByText('Итого')).toBeInTheDocument();
    expect(screen.getByText('2 500,00')).toBeInTheDocument(); // total
  });

  it('a click makes the whole cell the field; Enter commits and the sum, VAT and total follow', async () => {
    const user = userEvent.setup();
    const { container } = renderUi(<Harness tender={tender()} />);
    await edit(user, 'Кол-во', 0, '3');
    expect(screen.getByText('3 000,00')).toBeInTheDocument();
    expect(screen.getByText('540,98')).toBeInTheDocument();
    expect(screen.getByText('3 500,00')).toBeInTheDocument();
    expect(container.querySelector('table input')).toBeNull();
  });

  it('clicking a number cell selects its text, so typing replaces the number; typing on a focused cell starts with that key', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await user.click(cells('Кол-во')[0]);
    await user.keyboard('7{Enter}');
    expect(cells('Кол-во')[0]).toHaveTextContent('7');
    cells('Кол-во')[1].focus();
    await user.keyboard('4');
    expect(field('Кол-во').value).toBe('4');
    await user.keyboard('2{Enter}');
    expect(cells('Кол-во')[1]).toHaveTextContent('42');
  });

  it('Escape drops the edit; leaving the cell commits it', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await user.click(cells('Кол-во')[0]);
    await user.type(field('Кол-во'), '9{Escape}');
    expect(cells('Кол-во')[0]).toHaveTextContent('2');
    await user.click(cells('Кол-во')[0]);
    await user.clear(field('Кол-во'));
    await user.type(field('Кол-во'), '8');
    await user.click(document.body);
    expect(cells('Кол-во')[0]).toHaveTextContent('8');
  });

  it('quantity takes up to three digits, the price up to 9 999 999,99 with comma decimals', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await user.click(cells('Цена, руб.')[0]);
    await user.clear(field('Цена, руб.'));
    await user.type(field('Цена, руб.'), '12345678');
    expect(field('Цена, руб.').value).toBe('1234567'); // no eighth integer digit
    await user.type(field('Цена, руб.'), ',555');
    expect(field('Цена, руб.').value).toBe('1234567,55'); // no third decimal
    await user.clear(field('Цена, руб.'));
    await user.type(field('Цена, руб.'), '9999999,999');
    expect(field('Цена, руб.').value).toBe('9999999,99');
    await user.keyboard('{Enter}');
    expect(cells('Цена, руб.')[0]).toHaveTextContent('9 999 999,99');
    await user.click(cells('Кол-во')[1]);
    await user.clear(field('Кол-во'));
    await user.type(field('Кол-во'), '12345');
    expect(field('Кол-во').value).toBe('123');
    await user.keyboard('{Enter}');
  });

  it('has no limit on a sum: 999 x 9 999 999,99 is shown in full, in the row and in the totals', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await edit(user, 'Цена, руб.', 0, '9999999,99');
    await edit(user, 'Кол-во', 0, '999');
    expect(cells('Кол-во')[0]).toHaveTextContent('999');
    expect(cells('Цена, руб.')[0]).toHaveTextContent('9 999 999,99');
    expect(screen.getAllByText('9 989 999 990,01').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1 801 475 408,03').length).toBeGreaterThan(0);
  });

  it('an editable cell is announced with its value, not only the column name', () => {
    renderUi(<Harness tender={tender()} />);
    expect(screen.getByLabelText('Кол-во: 2')).toBeInTheDocument();
    expect(screen.getByLabelText('Цена, руб.: 1000')).toBeInTheDocument();
  });

  it('name, sum and VAT are not editable', async () => {
    const user = userEvent.setup();
    const { container } = renderUi(<Harness tender={tender()} />);
    await user.click(screen.getByText('Альфа'));
    await user.click(screen.getByText('2 000,00'));
    await user.click(screen.getByText('360,66'));
    expect(container.querySelector('table input')).toBeNull();
  });

  it('a typed article that exactly matches the catalogue fills the name and the price (the price stays editable)', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    const item = (await api.listCatalog()).find((c) => c.sku === 'KL4863RAPFS')!;
    await edit(user, 'Артикул', 0, item.sku);
    expect(await screen.findByText(item.name)).toBeInTheDocument();
    expect(cells('Цена, руб.')[0]).toHaveTextContent(formatAmount(item.priceRub));
    await edit(user, 'Цена, руб.', 0, '3000');
    expect(cells('Цена, руб.')[0]).toHaveTextContent('3 000,00');
    expect(cells('Артикул')[0]).toHaveTextContent(item.sku);
  });

  it('the same article in another letter case keeps a hand-edited price', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    const item = (await api.listCatalog()).find((c) => c.sku === 'KL4863RAPFS')!;
    await edit(user, 'Артикул', 0, item.sku);
    await screen.findByText(item.name);
    await edit(user, 'Цена, руб.', 0, '3000');
    await edit(user, 'Артикул', 0, item.sku.toLowerCase());
    expect(cells('Цена, руб.')[0]).toHaveTextContent('3 000,00');
    expect(cells('Артикул')[0]).toHaveTextContent(item.sku);
  });

  it('an article typed before the catalogue has loaded keeps the name, and is matched when the catalogue arrives', async () => {
    const user = userEvent.setup();
    const real = await api.listCatalog();
    let arrive!: () => void;
    const spy = jest.spyOn(api, 'listCatalog').mockImplementation(() => new Promise((resolve) => (arrive = () => resolve(real))));
    renderUi(<Harness tender={tender()} />);
    const item = real.find((c) => c.sku === 'KL4863RAPFS')!;
    await edit(user, 'Артикул', 0, item.sku);
    expect(screen.getByText('Альфа')).toBeInTheDocument(); // not cleared while the catalogue is unknown
    await act(async () => arrive());
    expect(await screen.findByText(item.name)).toBeInTheDocument();
    expect(cells('Цена, руб.')[0]).toHaveTextContent(formatAmount(item.priceRub));
    spy.mockRestore();
  });

  it('an unknown article is kept as typed, its name shows a dash and the row cannot be saved', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeEnabled();
    await edit(user, 'Артикул', 0, 'NO-SUCH-1');
    expect(cells('Артикул')[0]).toHaveTextContent('NO-SUCH-1');
    expect(screen.queryByText('Альфа')).not.toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  });

  it('marks a cell the user changed against the system proposal', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    expect(cells('Кол-во')[0].className).not.toMatch(/editedCell/);
    await edit(user, 'Кол-во', 0, '5');
    expect(cells('Кол-во')[0].className).toMatch(/editedCell/);
    expect(cells('Кол-во')[1].className).not.toMatch(/editedCell/);
  });

  it('adds a row, which blocks saving until it is filled', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: /Добавить позицию/ }));
    expect(cells('Кол-во')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  });

  it('the «Добавить позицию» bar is the full-width dashed button inside the table, under the last row and above the totals', () => {
    const { container } = renderUi(<Harness tender={tender()} />);
    const bar = screen.getByRole('button', { name: /Добавить позицию/ });
    expect(container.querySelectorAll('button').length).toBeGreaterThan(0);
    const body = container.querySelector('tbody')!;
    expect(body.contains(bar)).toBe(true);
    expect(body.lastElementChild!.contains(bar)).toBe(true);
    expect(container.querySelector('tfoot')!.contains(bar)).toBe(false);
    expect(bar.className).toMatch(/dashed/);
  });

  it('a row can be deleted with the trash icon in the row', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await user.click(screen.getByRole('button', { name: /Добавить позицию/ }));
    expect(cells('Кол-во')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
    const buttons = screen.getAllByRole('button', { name: 'Удалить позицию' });
    expect(buttons).toHaveLength(3);
    await user.click(buttons[2]);
    expect(cells('Кол-во')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeEnabled();
  });

  it('the date pickers do not offer days before the demo today', async () => {
    const user = userEvent.setup();
    const t = tender();
    renderUi(<Harness tender={{ ...t, proposal: { ...t.proposal, system: { ...t.proposal.system, deliveryDate: '2026-12-10', validUntil: '2026-12-10' } } }} />);
    await user.click(screen.getByRole('button', { name: /Срок поставки/ }));
    const days = () => [...document.querySelectorAll('.mantine-DatePickerInput-day')] as HTMLElement[];
    await waitFor(() => expect(days().length).toBeGreaterThan(0));
    const disabled = days().filter((d) => d.hasAttribute('data-disabled')).map((d) => d.textContent);
    expect(disabled).toContain('1'); // 1 December is before the demo today (2 December)
    expect(disabled).not.toContain('5');
  });

  it('Сохранить: preloader, then the saved text; an edit brings Сохранить back', async () => {
    const user = userEvent.setup();
    let finish!: () => void;
    jest.spyOn(api, 'saveProposal').mockImplementation(
      (_id, d) =>
        new Promise((resolve) => {
          finish = () => resolve({ system, saved: { ...d, savedAt: '2026-11-26T12:00:00Z' } });
        }),
    );
    renderUi(<Harness tender={tender()} />);
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));
    expect(screen.getByText('Генерируем коммерческое предложение')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Сохранить' })).not.toBeInTheDocument();
    await act(async () => finish());
    expect(await screen.findByText('Коммерческое предложение сохранено')).toBeInTheDocument();
    await edit(user, 'Кол-во', 0, '5');
    expect(screen.queryByText('Коммерческое предложение сохранено')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeEnabled();
  });

  it('keeps Сохранить disabled when a term is missing', () => {
    renderUi(<Harness tender={tender({ system: { ...system, validUntil: null } })} />);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  });

  it('drag and drop reorders the rows (grip of the first row dropped on the last)', async () => {
    const { container } = renderUi(<Harness tender={tender()} />);
    await waitFor(() => expect(skuOrder()).toEqual(['KL-A', 'RG-B']));
    const rows = container.querySelectorAll('tbody tr');
    const grip = rows[0].querySelector('[data-dnd-grip] div') as HTMLElement;
    const dataTransfer = { setData: jest.fn(), getData: jest.fn(), setDragImage: jest.fn(), dropEffect: 'move', types: [] };
    fireEvent.dragStart(grip, { dataTransfer });
    fireEvent.dragEnter(rows[1], { dataTransfer, clientY: 5 });
    fireEvent.dragOver(rows[1], { dataTransfer, clientY: 5 });
    fireEvent.drop(rows[1], { dataTransfer, clientY: 5 });
    fireEvent.dragEnd(grip, { dataTransfer });
    await waitFor(() => expect(skuOrder()).toEqual(['RG-B', 'KL-A']));
  });
});

describe('ProposalToolbar', () => {
  const buttons = () => ({
    pdf: screen.getByRole('button', { name: 'Скачать КП в pdf' }),
    docx: screen.getByRole('button', { name: 'Скачать КП в docx' }),
  });

  it('has the title, Обновить and both round downloads, disabled while nothing is saved', () => {
    renderUi(<Harness tender={tender()} />);
    expect(screen.getByText('Коммерческое предложение')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Обновить/ })).toBeEnabled();
    expect(buttons().pdf).toBeDisabled();
    expect(buttons().docx).toBeDisabled();
  });

  it('the downloads have tooltips even while disabled', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await user.hover(buttons().pdf.parentElement!);
    expect(await screen.findByText('Скачать КП в pdf', { selector: '[role="tooltip"]' })).toBeInTheDocument();
  });

  it('downloads stay enabled for the saved version while the draft is dirty, and use `saved`', async () => {
    const user = userEvent.setup();
    const saved = { ...system, savedAt: '2026-11-25T12:00:00Z' };
    renderUi(<Harness tender={tender({ saved })} />);
    await edit(user, 'Кол-во', 0, '9');
    expect(buttons().pdf).toBeEnabled();
    await user.click(buttons().pdf);
    await waitFor(() => expect(downloadKp).toHaveBeenCalledTimes(1));
    const [format, , savedArg] = (downloadKp as jest.Mock).mock.calls[0];
    expect(format).toBe('pdf');
    expect(savedArg.rows[0].qty).toBe(2); // not the edited 9
    await user.click(buttons().docx);
    await waitFor(() => expect((downloadKp as jest.Mock).mock.calls[1][0]).toBe('docx'));
  });

  it('Обновить has the orange dot only while the draft differs from the system proposal, and resets without an API call', async () => {
    const user = userEvent.setup();
    const save = jest.spyOn(api, 'saveProposal');
    renderUi(<Harness tender={tender()} />);
    const refresh = () => screen.getByRole('button', { name: /Обновить/ });
    expect(refresh()).not.toHaveAttribute('data-stale');
    await edit(user, 'Кол-во', 0, '9');
    expect(refresh()).toHaveAttribute('data-stale', 'true');
    await user.click(refresh());
    expect(cells('Кол-во')[0]).toHaveTextContent('2');
    expect(refresh()).not.toHaveAttribute('data-stale');
    expect(save).not.toHaveBeenCalled();
  });
  describe('manual check mark', () => {
    // user-event hover does not open the floating tooltip inside this table in jsdom; dispatch the events directly.
    const pointAt = (el: HTMLElement) => {
      fireEvent.mouseEnter(el);
      fireEvent.pointerEnter(el);
    };

    const flagged: ProposalDraft = {
      ...system,
      rows: [
        { ...system.rows[0], manualCheck: true, manualCheckNote: 'Гарантия 5 лет не проверена по каталогу' },
        { ...system.rows[1], manualCheck: false, manualCheckNote: null },
        { id: 'r3', sku: 'KL-C', name: 'Гамма', qty: 1, priceRub: 100, vatRate: 22, manualCheck: true, manualCheckNote: null },
      ],
    };

    it('marks a flagged row and shows the note in the hint', async () => {
      renderUi(<Harness tender={tender({ system: flagged })} />);
      const marks = screen.getAllByText('Проверить вручную');
      expect(marks).toHaveLength(2);
      pointAt(marks[0]);
      expect(await screen.findByRole('tooltip', {}, { timeout: 4000 })).toHaveTextContent('Гарантия 5 лет не проверена по каталогу');
    });

    it('lets the keyboard and screen readers reach the note', () => {
      renderUi(<Harness tender={tender({ system: flagged })} />);
      const mark = screen.getAllByText('Проверить вручную')[0];
      expect(mark).toHaveAttribute('tabindex', '0');
      expect(screen.getAllByRole('note', { name: /Проверить вручную/ })).toHaveLength(2);
      expect(mark).toHaveAttribute('aria-label', expect.stringContaining('Гарантия 5 лет не проверена по каталогу'));
    });

    it('falls back to the default text when the note is empty', async () => {
      renderUi(<Harness tender={tender({ system: flagged })} />);
      pointAt(screen.getAllByText('Проверить вручную')[1]);
      expect(await screen.findByRole('tooltip', {}, { timeout: 4000 })).toHaveTextContent(ru.proposal.manualCheckFallback);
    });

    it('shows no mark for rows without the fields or with manualCheck=false', () => {
      renderUi(<Harness tender={tender()} />);
      expect(screen.queryByText('Проверить вручную')).not.toBeInTheDocument();
      renderUi(<Harness tender={tender({ system: { ...system, rows: system.rows.map((r) => ({ ...r, manualCheck: false })) } })} />);
      expect(screen.queryByText('Проверить вручную')).not.toBeInTheDocument();
    });
  });
});
