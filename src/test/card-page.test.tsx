import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient } from '@tanstack/react-query';
import { api, DEFAULT_NOW } from '@/api';
import { getDetail, saveDetail } from '@/api/mock/store';
import { STATUS_LABEL } from '@/i18n/ru';
import { renderThemed as renderUi } from '@/test/renderThemed';
import { CardPage } from '@/pages/tenders/[id]';

const mockRouter: { query: { id?: string }; pathname: string; isReady: boolean; push: jest.Mock } = {
  query: {},
  pathname: '/tenders/[id]',
  isReady: true,
  push: jest.fn(),
};
jest.mock('next/router', () => ({ useRouter: () => mockRouter }));

const mockNotify = jest.fn();
jest.mock('@/ui/notification', () => ({ useNotifications: () => ({ showNotification: mockNotify }) }));

const open = (id: string, client?: QueryClient) => {
  mockRouter.query = { id };
  return renderUi(<CardPage />, client);
};

beforeEach(async () => {
  window.history.pushState({}, '', '/');
  window.sessionStorage.clear();
  mockNotify.mockClear();
  await api.resetDemo();
});

const statusInput = () => screen.findByRole('textbox', { name: 'Статус' });

describe('tender card page', () => {
  it('shows loading, then the not-found message with the back link for an unknown id', async () => {
    open('nope');
    expect(screen.getByText('Загрузка…')).toBeInTheDocument();
    expect(await screen.findByText('Заявка не найдена')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'К списку заявок' })).toHaveAttribute('href', '/tenders');
  });

  it('shows an error with retry when the query fails', async () => {
    const spy = jest.spyOn(api, 'getTender').mockRejectedValue(new Error('boom'));
    open('tnd-10');
    expect(await screen.findByText('Не удалось загрузить заявку')).toBeInTheDocument();
    expect(screen.queryByText('Заявка не найдена')).not.toBeInTheDocument();
    spy.mockRestore();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText('Номер')).toBeInTheDocument();
  });

  it('keeps a successfully loaded card visible when a refetch fails', async () => {
    const id = 'tnd-10';
    const detail = await api.getTender(id, DEFAULT_NOW);
    const spy = jest.spyOn(api, 'getTender').mockResolvedValueOnce(detail).mockRejectedValue(new Error('offline'));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    open(id, client);
    expect(await screen.findByText(detail!.listings[0].number)).toBeInTheDocument();

    await act(async () => {
      await client.invalidateQueries({ queryKey: ['tender', id] });
    });
    await waitFor(() =>
      expect(client.getQueryCache().findAll({ queryKey: ['tender', id] })[0]?.state.error)
        .toEqual(expect.any(Error)),
    );

    expect(screen.getByText(detail!.listings[0].number)).toBeInTheDocument();
    expect(screen.queryByText('Не удалось загрузить заявку')).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it('smoke: header, both halves, tabs, the КП toolbar and the editor render for the default fixtures', async () => {
    open('tnd-10');
    const d = (await api.getTender('tnd-10', DEFAULT_NOW))!;
    expect(await screen.findByText(d.listings[0].number)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'К списку заявок' })).toHaveAttribute('href', '/tenders');
    expect(screen.getByRole('link', { name: 'Оригинал на площадке' })).toHaveAttribute('href', d.listings[0].url);
    const left = screen.getByTestId('card-left');
    expect(within(left).getAllByRole('tab').map((t) => t.textContent)).toEqual(['Обзор', 'Документы', 'Комментарии 0']);
    const right = screen.getByTestId('card-right');
    expect(within(right).getByText('Коммерческое предложение')).toBeInTheDocument();
    expect(within(right).getByRole('button', { name: 'Обновить' })).toBeInTheDocument();
    expect(within(right).getByRole('button', { name: 'Скачать КП в pdf' })).toBeDisabled();
    expect(within(right).getByRole('button', { name: 'Скачать КП в docx' })).toBeDisabled();
  });

  it('Обзор renders the information block with the tender title and the Анализ block with the score digit', async () => {
    open('tnd-10');
    const d = (await api.getTender('tnd-10', DEFAULT_NOW))!;
    const info = await screen.findByTestId('info-block');
    expect(within(info).getByRole('heading', { name: d.title })).toBeInTheDocument();
    expect(within(info).getByText(d.customer.name)).toBeInTheDocument();
    const analysis = screen.getByTestId('analysis-block');
    expect(within(analysis).getByRole('heading', { name: 'Анализ' })).toBeInTheDocument();
    expect(within(analysis).getByTestId('score-digit')).toHaveTextContent(d.score === null ? '—' : String(d.score));
    expect(within(analysis).getAllByTestId('score-mark').length).toBe(d.scoreConditions.length);
    expect(within(analysis).getAllByTestId('admission-mark').length).toBe(d.admission.conditions.length);
  });

  it('shows the comment count in the Комментарии tab label and opens the thread', async () => {
    await api.addComment('tnd-12', 'Первый', 'Менеджер', DEFAULT_NOW);
    await api.addComment('tnd-12', 'Второй', 'Менеджер', DEFAULT_NOW);
    const readComments = jest.spyOn(api, 'listComments');
    const first = open('tnd-12');
    const tab = await screen.findByRole('tab', { name: 'Комментарии 2' });
    expect(readComments).not.toHaveBeenCalled();
    await userEvent.click(tab);
    expect(await screen.findByText('Первый')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Написать комментарий' })).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: 'Написать комментарий' }), 'Третий');
    await userEvent.click(screen.getByRole('button', { name: 'Отправить' }));
    expect(await screen.findByText('Третий')).toBeInTheDocument();
    expect(await screen.findByRole('tab', { name: 'Комментарии 3' })).toBeInTheDocument();
    first.unmount();
    open('tnd-12');
    await userEvent.click(await screen.findByRole('tab', { name: 'Комментарии 3' }));
    expect(await screen.findByText('Третий')).toBeInTheDocument();
    readComments.mockRestore();
  });

  describe('status select', () => {
    it('offers the current status and the allowed next ones, and applies a choice', async () => {
      open('tnd-12');
      const input = await statusInput();
      expect(input).toHaveValue('Новая');
      const labels = Object.values(STATUS_LABEL);
      const options = screen
        .getAllByRole('option', { hidden: true })
        .map((o) => o.textContent)
        .filter((t) => labels.includes(t as string));
      // tnd-12 has no saved КП, so «КП готово» is not offered.
      expect(options).toEqual(['Новая', 'Исключена', 'Отклонена']);
      fireEvent.click(screen.getByRole('option', { name: 'Исключена', hidden: true }));
      // The choice only opens the dialog: nothing is saved until «Сохранить».
      const dialog = await screen.findByRole('dialog', { name: 'Смена статуса' });
      expect(within(dialog).getByTestId('status-chips')).toHaveTextContent('сНоваянаИсключена');
      expect((await api.getTender('tnd-12', DEFAULT_NOW))!.status).toBe('new');
      const before = (await api.getTender('tnd-12', DEFAULT_NOW))!.comments.length;
      fireEvent.change(within(dialog).getByRole('textbox', { name: 'Комментарий' }), { target: { value: 'не наш профиль' } });
      await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
      await waitFor(() => expect(input).toHaveValue('Исключена'));
      await waitFor(async () => expect((await api.getTender('tnd-12', DEFAULT_NOW))!.status).toBe('excluded'));
      const after = (await api.getTender('tnd-12', DEFAULT_NOW))!;
      expect(after.comments).toHaveLength(before + 1);
      expect(after.comments.at(-1)).toMatchObject({ kind: 'status_change', authorName: 'Менеджер', fromStatus: 'new', toStatus: 'excluded', text: 'не наш профиль' });
      // The same feed is in the «Комментарии» tab, with the count.
      await userEvent.click(await screen.findByRole('tab', { name: /Комментарии/ }));
      expect(await screen.findByRole('group', { name: 'Менеджер сменил статус с Новая на Исключена' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: `Комментарии ${before + 1}` })).toBeInTheDocument();
    });

    it('cancelling the dialog changes nothing', async () => {
      const spy = jest.spyOn(api, 'setStatus');
      open('tnd-12');
      const input = await statusInput();
      fireEvent.click(screen.getByRole('option', { name: 'Исключена', hidden: true }));
      const dialog = await screen.findByRole('dialog', { name: 'Смена статуса' });
      expect(within(dialog).getAllByRole('button').map((b) => b.textContent).filter((t) => t === 'Отменить' || t === 'Сохранить')).toEqual(['Отменить', 'Сохранить']);
      // The arrow is read as words: «с Новая на Исключена».
      expect(within(dialog).getByTestId('status-chips')).toHaveTextContent('сНоваянаИсключена');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Отменить' }));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(input).toHaveValue('Новая');
      expect(spy).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it('is read-only for a final status, as in the list', async () => {
      const real = await api.getTender('tnd-12', DEFAULT_NOW);
      const spy = jest.spyOn(api, 'getTender').mockResolvedValue({ ...real!, status: 'won' });
      open('tnd-12');
      const input = await statusInput();
      expect(input).toHaveValue('Выиграна');
      expect(input).toBeDisabled();
      spy.mockRestore();
    });

    it('locks the select while the change is being saved', async () => {
      let finish!: () => void;
      const spy = jest.spyOn(api, 'setStatus').mockImplementation(() => new Promise((_, reject) => (finish = () => reject(new Error('late')))));
      open('tnd-12');
      const input = await statusInput();
      fireEvent.click(screen.getByRole('option', { name: 'Исключена', hidden: true }));
      await userEvent.click(within(await screen.findByRole('dialog', { name: 'Смена статуса' })).getByRole('button', { name: 'Сохранить' }));
      await waitFor(() => expect(input).toBeDisabled());
      await act(async () => finish());
      await waitFor(() => expect(input).toBeEnabled());
      spy.mockRestore();
    });

    it('rolls back and notifies when the API fails', async () => {
      const spy = jest.spyOn(api, 'setStatus').mockRejectedValue(new Error('boom'));
      open('tnd-12');
      const input = await statusInput();
      fireEvent.click(screen.getByRole('option', { name: 'Исключена', hidden: true }));
      const dialog = await screen.findByRole('dialog', { name: 'Смена статуса' });
      const comment = within(dialog).getByRole('textbox', { name: 'Комментарий' });
      await userEvent.type(comment, 'не терять этот текст');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
      await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' })));
      await waitFor(() => expect(input).toHaveValue('Новая'));
      expect(screen.getByRole('dialog', { name: 'Смена статуса' })).toBeInTheDocument();
      expect(comment).toHaveValue('не терять этот текст');
      expect((await api.getTender('tnd-12', DEFAULT_NOW))!.comments.filter((c) => c.kind === 'status_change')).toHaveLength(0);
      spy.mockRestore();
    });
  });

  describe('manager decision', () => {
    it('is no longer in the Обзор UI (the status expresses it); the API still records it', async () => {
      const spy = jest.spyOn(api, 'setDecision');
      open('tnd-12');
      await screen.findByTestId('analysis-block');
      for (const name of ['Идём', 'Нет', 'Позже']) expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
      expect(screen.queryByTestId('decision-state')).not.toBeInTheDocument();
      expect(spy).not.toHaveBeenCalled();
      const t = await api.setDecision('tnd-12', 'later', '', DEFAULT_NOW);
      expect(t.decision?.value).toBe('later');
      spy.mockRestore();
    });
  });

  describe('Документы', () => {
    it('lists the tender files in the select and loads the viewer', async () => {
      open('tnd-04');
      await userEvent.click(await screen.findByRole('tab', { name: 'Документы' }));
      // jsdom has no layout, so the page area stays empty; the footer (select, zoom, replace, download) is what renders.
      expect(await screen.findByRole('button', { name: 'Заменить файл' })).toBeInTheDocument();
      expect(screen.getByDisplayValue('Извещение.pdf')).toBeInTheDocument();
      const options = screen
        .getAllByRole('option', { hidden: true })
        .map((o) => o.textContent)
        .filter((t) => /\.(pdf|docx)$/.test(t ?? ''));
      expect(options).toEqual(['Извещение.pdf', 'Техническое задание.docx']);
      expect(screen.getByRole('button', { name: 'Увеличить масштаб' })).toBeInTheDocument();
      const download = screen.getByRole('button', { name: 'Скачать исходный файл' }).closest('a');
      expect(download).toHaveAttribute('href', '/mock-docs/tnd-04-1.pdf');
      expect(download).toHaveAttribute('download');
      expect(download).not.toHaveAttribute('target');
    });
  });

  it('«Заменить файл» is a mock: it shows the chosen file name', async () => {
    open('tnd-04');
    await userEvent.click(await screen.findByRole('tab', { name: 'Документы' }));
    await screen.findByRole('button', { name: 'Заменить файл' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, new File(['x'], 'new-spec.pdf', { type: 'application/pdf' }), { applyAccept: false });
    expect(await screen.findByTestId('chosen-file')).toHaveTextContent('Выбран: new-spec.pdf');
  });

  describe('back link', () => {
    const KEY = 'aiforge.list.query.v1';
    const backHref = async () => {
      const all = await api.listTenders({ filters: {}, sort: null, page: 1, pageSize: 1000, now: DEFAULT_NOW });
      open(all.items[0].id);
      await screen.findByTestId('card-left');
      return screen.getByRole('link', { name: 'К списку заявок' }).getAttribute('href');
    };

    it('keeps the saved list state', async () => {
      window.sessionStorage.setItem(KEY, 'archive=1&status=processing&sort=score%3Adesc&page=2');
      await waitFor(async () => expect(await backHref()).toBe('/tenders?archive=1&status=processing&sort=score%3Adesc'));
    });

    it('drops the retired tab=, admission= and quick= params from a saved link', async () => {
      window.sessionStorage.setItem(KEY, 'tab=review&admission=excluded&quick=burning');
      expect(await backHref()).toBe('/tenders');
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
