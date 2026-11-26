import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/api';
import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/ui/theme-provider';
import { makeDetail } from '@/test/factory';
import type { ProposalDraft, TenderDetail } from '@/model/tender';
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
    { id: 'r2', sku: 'RG-B', name: 'Бета реестровое', qty: 1, priceRub: 500, vatRate: 0 },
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

const skuInputs = () =>
  screen.getAllByLabelText('Артикул').filter((el): el is HTMLInputElement => el instanceof HTMLInputElement);
const skuOrder = () => skuInputs().map((el) => el.value);
const qtyInputs = () => screen.getAllByLabelText('Кол-во') as HTMLInputElement[];

beforeAll(() => {
  // jsdom has no scrollIntoView; Mantine's combobox calls it.
  Element.prototype.scrollIntoView = jest.fn();
});

afterEach(() => jest.restoreAllMocks());

describe('ProposalEditor', () => {
  it('shows columns, rows, VAT («Без НДС» for rate 0) and the totals row', () => {
    renderUi(<Harness tender={tender()} />);
    for (const h of ['Артикул', 'Наименование', 'Кол-во', 'Цена, руб.', 'Сумма, руб.', 'В т.ч. НДС, руб.']) {
      expect(screen.getByText(h)).toBeInTheDocument();
    }
    expect(screen.getByText('Альфа')).toBeInTheDocument();
    expect(screen.getByText('2 000,00')).toBeInTheDocument(); // sum of row 1
    expect(screen.getAllByText('360,66')).toHaveLength(2); // VAT 22 % of 2000: row and totals
    expect(screen.getByText('Без НДС')).toBeInTheDocument();
    expect(screen.getByText('Итого')).toBeInTheDocument();
    expect(screen.getByText('2 500,00')).toBeInTheDocument(); // total
  });

  it('recomputes sum, VAT and total when the quantity changes', async () => {
    renderUi(<Harness tender={tender()} />);
    fireEvent.change(qtyInputs()[0], { target: { value: '3' } });
    expect(screen.getByText('3 000,00')).toBeInTheDocument();
    expect(screen.getAllByText('540,98')).toHaveLength(2);
    expect(screen.getByText('3 500,00')).toBeInTheDocument();
  });

  it('choosing a sku from the catalogue fills name, price and VAT rate', async () => {
    const user = userEvent.setup();
    const { container } = renderUi(<Harness tender={tender()} />);
    const catalog = await api.listCatalog();
    const item = catalog.find((c) => c.sku !== 'KL-A' && c.sku !== 'RG-B')!;
    await waitFor(() => expect(skuOrder()).toEqual(['KL-A', 'RG-B']));
    await user.click(skuInputs()[0]);
    // The dropdown is mounted hidden under jsdom (no layout), hence hidden: true.
    const options = await screen.findAllByRole('option', { name: new RegExp(item.sku), hidden: true });
    fireEvent.click(options[0]); // the first row's dropdown
    const firstRow = () => container.querySelectorAll('tbody tr')[0];
    // cells: grip, sku, name
    await waitFor(() => expect(firstRow().querySelectorAll('td')[2].textContent).toBe(item.name));
    expect(skuOrder()[0]).toBe(item.sku);
    const price = screen.getAllByLabelText('Цена, руб.')[0] as HTMLInputElement;
    expect(Number(price.value)).toBe(item.priceRub);
    if (item.vatRate === 0) expect(screen.getAllByText('Без НДС')).toHaveLength(3); // both rows and the total
  });

  it('adds a row, which blocks saving until it is filled', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: /Добавить позицию/ }));
    expect(qtyInputs()).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
  });

  it('a row can be deleted with the trash icon in the row', async () => {
    const user = userEvent.setup();
    renderUi(<Harness tender={tender()} />);
    await user.click(screen.getByRole('button', { name: /Добавить позицию/ }));
    expect(qtyInputs()).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled();
    const buttons = screen.getAllByRole('button', { name: 'Удалить позицию' });
    expect(buttons).toHaveLength(3);
    await user.click(buttons[2]);
    expect(qtyInputs()).toHaveLength(2);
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
    fireEvent.change(qtyInputs()[0], { target: { value: '5' } });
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
    pdf: screen.getByRole('button', { name: '.pdf' }),
    docx: screen.getByRole('button', { name: '.docx' }),
  });

  it('has the title, Обновить and both downloads disabled while nothing is saved', () => {
    renderUi(<Harness tender={tender()} />);
    expect(screen.getByText('Коммерческое предложение')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Обновить/ })).toBeEnabled();
    expect(buttons().pdf).toBeDisabled();
    expect(buttons().docx).toBeDisabled();
  });

  it('downloads stay enabled for the saved version while the draft is dirty, and use `saved`', async () => {
    const user = userEvent.setup();
    const saved = { ...system, savedAt: '2026-11-25T12:00:00Z' };
    renderUi(<Harness tender={tender({ saved })} />);
    fireEvent.change(qtyInputs()[0], { target: { value: '9' } });
    expect(buttons().pdf).toBeEnabled();
    await user.click(buttons().pdf);
    await waitFor(() => expect(downloadKp).toHaveBeenCalledTimes(1));
    const [format, , savedArg] = (downloadKp as jest.Mock).mock.calls[0];
    expect(format).toBe('pdf');
    expect(savedArg.rows[0].qty).toBe(2); // not the edited 9
    await user.click(buttons().docx);
    await waitFor(() => expect((downloadKp as jest.Mock).mock.calls[1][0]).toBe('docx'));
  });

  it('Обновить resets the table to the system proposal without an API call', async () => {
    const user = userEvent.setup();
    const save = jest.spyOn(api, 'saveProposal');
    renderUi(<Harness tender={tender()} />);
    fireEvent.change(qtyInputs()[0], { target: { value: '9' } });
    await user.click(screen.getByRole('button', { name: /Обновить/ }));
    expect(qtyInputs()[0].value).toBe('2');
    expect(save).not.toHaveBeenCalled();
  });
});
