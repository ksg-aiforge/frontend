import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { normalizeNmc } from '@/model/tender';
import { makeTender } from '@/test/factory';
import { renderUi } from '@/test/render';
import { TenderTable } from './TenderTable';

const NOW = new Date('2026-12-02T09:00:00+03:00');

function setup(items = [makeTender()], over: Partial<Parameters<typeof TenderTable>[0]> = {}) {
  const onSort = jest.fn();
  const onOpen = jest.fn();
  renderUi(
    <TenderTable items={items} now={NOW} sort={null} onSort={onSort} onOpen={onOpen} {...over} />,
  );
  return { onSort, onOpen };
}

describe('TenderTable', () => {
  it('shows the "нет НМЦ" tag and no "0 ₽" for absent НМЦ', () => {
    setup([makeTender({ nmc: normalizeNmc({ amountRub: 0 }) })]);
    expect(screen.getByText('нет НМЦ')).toBeInTheDocument();
    expect(screen.queryByText(/0 ₽/)).not.toBeInTheDocument();
  });

  it('truncates a long title and exposes the full text in a title attribute', () => {
    const title = 'Поставка лицензий '.repeat(40);
    expect(title.length).toBeGreaterThan(500);
    setup([makeTender({ title })]);
    const el = document.querySelector(`[title="${title}"]`)!;
    expect(el).toBeTruthy();
    expect(el.className).toContain('truncate');
  });

  it('links the title to the first listing url in a new tab without opening the card', async () => {
    const { onOpen } = setup([makeTender({ title: 'Антивирус' })]);
    const link = screen.getByRole('link', { name: /Антивирус/ });
    expect(link).toHaveAttribute('href', 'https://example.test/100');
    expect(link).toHaveAttribute('target', '_blank');
    await userEvent.click(link);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('renders the title as plain text when the listing url is not http(s)', () => {
    setup([
      makeTender({
        title: 'Опасная ссылка',
        listings: [{ source: 'tektorg', number: '1', url: 'javascript:alert(1)' }],
      }),
    ]);
    expect(screen.getByText('Опасная ссылка')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Опасная ссылка/ })).not.toBeInTheDocument();
  });

  it('opens the card on row click', async () => {
    const { onOpen } = setup([makeTender({ id: 'abc', customer: { name: 'Заказчик Х' } })]);
    await userEvent.click(screen.getByText('Заказчик Х'));
    expect(onOpen).toHaveBeenCalledWith('abc');
  });

  it('toggles sort by clicking a header and shows aria-sort', async () => {
    const { onSort } = setup([makeTender()], { sort: { key: 'deadline', dir: 'asc' } });
    const th = screen.getByRole('columnheader', { name: /Срок подачи/ });
    expect(th).toHaveAttribute('aria-sort', 'ascending');
    await userEvent.click(within(th).getByRole('button'));
    expect(onSort).toHaveBeenCalledWith('deadline');
    expect(screen.getByRole('columnheader', { name: /Заказчик/ })).not.toHaveAttribute('aria-sort');
  });

  it('shows at most two vendor tags plus "+N"', () => {
    setup([makeTender({ vendors: ['kaspersky', 'drweb', 'yandex', 'usergate'] })]);
    const cell = screen.getByTestId('vendors-cell');
    expect(within(cell).getByText('Kaspersky')).toBeInTheDocument();
    expect(within(cell).getByText('Dr.Web')).toBeInTheDocument();
    expect(within(cell).queryByText('Яндекс')).not.toBeInTheDocument();
    expect(within(cell).getByText('+2')).toBeInTheDocument();
  });

  it('shows the empty state', () => {
    setup([]);
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
  });

  it('shows the recommendation as given and the mayExtend note', () => {
    setup([makeTender({ recommendation: 'skip', mayExtend: true })]);
    expect(screen.getByText('Пропустить')).toBeInTheDocument();
    expect(screen.getByText('может сдвинуться')).toBeInTheDocument();
  });

  it('shows loading (never the empty message) and error with retry', async () => {
    const onRetry = jest.fn();
    const { unmount } = renderUi(
      <TenderTable items={[]} now={NOW} sort={null} onSort={jest.fn()} onOpen={jest.fn()} state="loading" />,
    );
    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
    expect(screen.queryByText('Ничего не найдено')).not.toBeInTheDocument();
    unmount();
    renderUi(
      <TenderTable items={[]} now={NOW} sort={null} onSort={jest.fn()} onOpen={jest.fn()} state="error" onRetry={onRetry} />,
    );
    expect(screen.queryByText('Ничего не найдено')).not.toBeInTheDocument();
    expect(screen.getByText('Не удалось загрузить заявки')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalled();
  });

  it('opens a row with the keyboard (Tab, Enter and Space)', async () => {
    const { onOpen } = setup([makeTender({ id: 'k1' })]);
    const row = screen.getAllByRole('row')[1];
    row.focus();
    expect(row).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onOpen).toHaveBeenCalledTimes(2);
    expect(onOpen).toHaveBeenCalledWith('k1');
  });

  it('does not open the card on Enter inside the title link', async () => {
    const { onOpen } = setup();
    screen.getByRole('link').focus();
    await userEvent.keyboard('{Enter}');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('sorts from the keyboard via a header button', async () => {
    const { onSort } = setup();
    await userEvent.tab();
    const btn = screen.getByRole('button', { name: /Срок подачи/ });
    btn.focus();
    await userEvent.keyboard('{Enter}');
    expect(onSort).toHaveBeenCalledWith('deadline');
  });

  it('opens the priority tooltip on keyboard focus', async () => {
    setup([
      makeTender({ score: 3, scoreConditions: [{ code: 'prepayment', verdict: 'yes' }], scoreExplanation: 'Пояснение' }),
    ]);
    screen.getAllByRole('row')[1].focus();
    await userEvent.tab();
    expect(await screen.findByText('Предоплата')).toBeInTheDocument();
  });
});
