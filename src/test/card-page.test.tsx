import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api, DEFAULT_NOW } from '@/api';
import { getDetail, saveDetail } from '@/api/mock/store';
import { renderUi } from '@/test/render';
import { CardPage } from '@/pages/tenders/[id]';

const mockRouter: { query: { id?: string }; pathname: string; isReady: boolean; push: jest.Mock } = {
  query: {},
  pathname: '/tenders/[id]',
  isReady: true,
  push: jest.fn(),
};
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));

const open = (id: string) => {
  mockRouter.query = { id };
  return renderUi(<CardPage />);
};

beforeEach(async () => {
  window.history.pushState({}, '', '/');
  window.sessionStorage.clear();
  await api.resetDemo();
});

const withDraft = (id: string) =>
  saveDetail({
    ...getDetail(id, DEFAULT_NOW)!,
    proposal: {
      system: getDetail(id, DEFAULT_NOW)!.proposal.system,
      saved: {
        rows: [{ id: 'r1', sku: 'S1', name: 'Лицензия', qty: 1, priceRub: 100, vatRate: 22 }],
        payment: 'prepay',
        deliveryDate: '2026-12-10',
        validUntil: '2026-12-31',
        savedAt: '2026-12-01T10:00:00+03:00',
      },
    },
  });

describe('tender card page', () => {
  it('shows the demo notice and badges only mock tenders', async () => {
    const all = await api.listTenders({ filters: {}, sort: null, page: 1, pageSize: 1000, now: DEFAULT_NOW });
    const mock = all.items.find((t) => t.mock)!;
    const real = all.items.find((t) => !t.mock)!;
    const view = open(mock.id);
    expect(await screen.findByTestId('demo-notice')).toBeInTheDocument();
    expect(screen.getByTestId('demo-badge')).toBeInTheDocument();
    view.unmount();
    open(real.id);
    expect(await screen.findByTestId('demo-notice')).toBeInTheDocument();
    expect(screen.queryByTestId('demo-badge')).not.toBeInTheDocument();
  });

  it('shows loading, then the not-found message with a link back for an unknown id', async () => {
    open('nope');
    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
    expect(await screen.findByText('Заявка не найдена')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Назад к списку' })).toHaveAttribute('href', '/tenders');
  });

  it('shows an error with retry when the query fails', async () => {
    const spy = jest.spyOn(api, 'getTender').mockRejectedValue(new Error('boom'));
    open('tnd-10');
    expect(await screen.findByText('Не удалось загрузить заявку')).toBeInTheDocument();
    expect(screen.queryByText('Заявка не найдена')).not.toBeInTheDocument();
    spy.mockRestore();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('link', { name: 'Назад к списку' })).toBeInTheDocument();
    expect(screen.getByTestId('card-title')).toBeInTheDocument();
  });

  it('renders the header, the panel and the back link', async () => {
    open('tnd-10');
    const d = (await api.getTender('tnd-10', DEFAULT_NOW))!;
    expect(await screen.findByTestId('card-title')).toHaveTextContent(d.title);
    expect(screen.getByRole('link', { name: 'Назад к списку' })).toHaveAttribute('href', '/tenders');
    expect(screen.getByTestId('deadline-cell')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Идём' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Нет' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Позже' })).toBeInTheDocument();
  });

  it('"Идём" needs a reason, then a review tender with a draft becomes quote_ready and the history shows it', async () => {
    withDraft('tnd-10');
    open('tnd-10');
    await userEvent.click(await screen.findByRole('button', { name: 'Идём' }));
    const dialog = await screen.findByRole('dialog');
    const submit = within(dialog).getByRole('button', { name: 'Подтвердить' });
    expect(submit).toBeDisabled();
    await userEvent.type(within(dialog).getByRole('textbox'), '   ');
    expect(submit).toBeDisabled();
    await userEvent.type(within(dialog).getByRole('textbox'), 'Подходит по цене');
    expect(submit).toBeEnabled();
    await userEvent.click(submit);
    await waitFor(() => expect(screen.getByTestId('card-status')).toHaveTextContent('КП готово'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('tab', { name: 'Комментарии и решение' }));
    expect(await screen.findByText('Подходит по цене')).toBeInTheDocument();
  });

  it('a review tender without a draft stays in review after "Идём"', async () => {
    open('tnd-12');
    await userEvent.click(await screen.findByRole('button', { name: 'Идём' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByRole('textbox'), 'Берём');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Подтвердить' }));
    await userEvent.click(await screen.findByRole('tab', { name: 'Комментарии и решение' }));
    expect(await screen.findByText('Берём')).toBeInTheDocument();
    expect(screen.getByTestId('card-status')).toHaveTextContent('На проверке');
  });

  it('"Нет" requires a reason and declines the tender; "Позже" needs none', async () => {
    open('tnd-12');
    await userEvent.click(await screen.findByRole('button', { name: 'Нет' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: 'Подтвердить' })).toBeDisabled();
    await userEvent.type(within(dialog).getByRole('textbox'), 'Не наш профиль');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Подтвердить' }));
    await waitFor(() => expect(screen.getByTestId('card-status')).toHaveTextContent('Отклонена'));
  });

  it('"Позже" records a decision without a dialog', async () => {
    const before = (await api.getTender('tnd-12', DEFAULT_NOW))!.decisionHistory.length;
    open('tnd-12');
    await userEvent.click(await screen.findByRole('button', { name: 'Позже' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Комментарии и решение' }));
    await waitFor(() => expect(screen.getAllByTestId('history-entry')).toHaveLength(before + 1));
    // `reason` is optional for "later": stored as an empty string.
    const stored = (await api.getTender('tnd-12', DEFAULT_NOW))!;
    expect(stored.decision).toMatchObject({ value: 'later', reason: '' });
    expect(stored.decisionHistory).toHaveLength(before + 1);
    expect(screen.getByTestId('card-status')).toHaveTextContent('На проверке');
  });

  it('the status select offers only the allowed next statuses and applies a choice', async () => {
    open('tnd-12');
    const select = await screen.findByLabelText('Статус');
    const options = within(select).getAllByRole('option').filter((o) => !(o as HTMLOptionElement).disabled);
    expect(options.map((o) => o.textContent)).toEqual(['КП готово', 'Отклонена', 'В архиве']);
    await userEvent.selectOptions(select, 'В архиве');
    await waitFor(() => expect(screen.getByTestId('card-status')).toHaveTextContent('В архиве'));
  });

  it('renders a comment with HTML as literal text', async () => {
    open('tnd-12');
    await userEvent.click(await screen.findByRole('tab', { name: 'Комментарии и решение' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Добавить комментарий' }), '<b>x</b>');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить' }));
    expect(await screen.findByText('<b>x</b>')).toBeInTheDocument();
    expect(document.querySelector('b')).toBeNull();
  });

  it('shows all 25 items of the long tender inside the scroll container', async () => {
    open('tnd-25');
    await userEvent.click(await screen.findByRole('tab', { name: 'Анализ' }));
    const box = await screen.findByTestId('items-scroll');
    expect(within(box).getAllByRole('row')).toHaveLength(26);
  });

  it('shows the quote-draft stub on the Files tab when there is no draft', async () => {
    open('tnd-12');
    await userEvent.click(await screen.findByRole('tab', { name: 'Файлы' }));
    expect(screen.getByText('Черновик КП ещё не подготовлен')).toBeInTheDocument();
  });

  describe('back link', () => {
    const KEY = 'aiforge.list.query.v1';
    const backHref = async () => {
      const all = await api.listTenders({ filters: {}, sort: null, page: 1, pageSize: 1000, now: DEFAULT_NOW });
      open(all.items[0].id);
      await screen.findByTestId('card-title');
      return screen.getByRole('link', { name: 'Назад к списку' }).getAttribute('href');
    };

    it('keeps the saved list state', async () => {
      window.sessionStorage.setItem(KEY, 'admission=review&sort=score%3Adesc&page=2');
      await waitFor(async () => expect(await backHref()).toBe('/tenders?admission=review&sort=score%3Adesc&page=2'));
    });

    it('rewrites a legacy tab= link as admission=', async () => {
      window.sessionStorage.setItem(KEY, 'tab=review&quick=burning');
      expect(await backHref()).toBe('/tenders?admission=review');
    });

    it.each([[null], [''], ['%%%garbage'], ['{"a":1}']])('is /tenders for saved value %p', async (v) => {
      if (v !== null) window.sessionStorage.setItem(KEY, v);
      expect(await backHref()).toBe('/tenders');
    });

    it.each([['//evil.test'], ['javascript:alert(1)'], ['?tab=<script>'], ['/\\evil.test'], ['tab=review#x=//evil.test']])(
      'never leaves /tenders for hostile saved value %p',
      async (v) => {
        window.sessionStorage.setItem(KEY, v);
        const href = (await backHref())!;
        expect(href).toMatch(/^\/tenders(\?[A-Za-z0-9_.~%=&-]*)?$/);
        expect(href).not.toMatch(/script|evil|javascript/);
      },
    );
  });
});
