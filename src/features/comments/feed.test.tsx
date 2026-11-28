import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/api';
import { renderThemed } from '@/test/renderThemed';
import { CommentThread } from './CommentThread';
import { MutationUncertainError, MutationUnconfirmedError } from '@/api/hybrid/rest';

const mockNotify = jest.fn();
jest.mock('@/ui/notification', () => ({ useNotifications: () => ({ showNotification: mockNotify }) }));

const ID = 'tnd-12';
const entries = () => screen.findAllByTestId('feed-entry');
const link = (el: HTMLElement, name: string) => within(el).queryByRole('button', { name });

beforeEach(async () => {
  window.history.pushState({}, '', '/');
  mockNotify.mockClear();
  await api.resetDemo();
});

describe('comment feed', () => {
  it('lists comments and status changes oldest first, newest at the bottom', async () => {
    await api.addComment(ID, 'первый', 'Менеджер');
    await api.setStatus(ID, 'excluded', { comment: 'второй' });
    await api.addComment(ID, 'третий', 'Менеджер');
    renderThemed(<CommentThread tenderId={ID} />);
    const list = await entries();
    expect(list.map((e) => e.getAttribute('data-kind'))).toEqual(['comment', 'status_change', 'comment']);
    expect(list.map((e) => e.textContent)).toEqual([expect.stringContaining('первый'), expect.stringContaining('второй'), expect.stringContaining('третий')]);
  });

  it('shows a status change as chips «X → Y» with the author, even without a comment', async () => {
    await api.setStatus(ID, 'excluded');
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    expect(within(e).getByRole('group', { name: 'Менеджер сменил статус с Новая на Исключена' })).toBeInTheDocument();
    expect(within(e).getByTestId('status-chips')).toHaveTextContent('сНоваянаИсключена');
    expect(e).toHaveTextContent('Менеджер');
  });

  it('own comment: «Изменить» edits inline, shows «изменено», and the text stays plain', async () => {
    await api.addComment(ID, 'было', 'Менеджер');
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    expect(e).not.toHaveTextContent('изменено');
    await userEvent.click(link(e, 'Изменить')!);
    // «Отменить» on the left, «Сохранить» on the right (DOM order is the visual order).
    expect(within(e).getAllByRole('button').map((b) => b.textContent)).toEqual(['Отменить', 'Сохранить']);
    const box = within(e).getByRole('textbox', { name: 'Текст комментария' });
    await userEvent.clear(box);
    // An empty comment cannot be saved.
    expect(within(e).getByRole('button', { name: 'Сохранить' })).toBeDisabled();
    await userEvent.type(box, '<b>стало</b>');
    await userEvent.click(within(e).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByTestId('feed-entry')).toHaveTextContent('изменено'));
    expect(screen.getByTestId('feed-entry')).toHaveTextContent('<b>стало</b>');
    expect((await api.listComments(ID))[0]).toMatchObject({ text: '<b>стало</b>' });
  });

  it('cancelling the edit keeps the text', async () => {
    await api.addComment(ID, 'было', 'Менеджер');
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    await userEvent.click(link(e, 'Изменить')!);
    await userEvent.type(within(e).getByRole('textbox', { name: 'Текст комментария' }), 'x');
    await userEvent.click(within(e).getByRole('button', { name: 'Отменить' }));
    expect(screen.getByTestId('feed-entry')).toHaveTextContent('было');
    expect((await api.listComments(ID))[0].text).toBe('было');
  });

  it('delete asks first; confirming removes the entry, cancelling keeps it', async () => {
    await api.addComment(ID, 'удалить меня', 'Менеджер');
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    await userEvent.click(link(e, 'Удалить')!);
    let dlg = await screen.findByRole('dialog', { name: 'Удаление комментария' });
    expect(within(dlg).getAllByRole('button').filter((b) => /Отменить|Удалить/.test(b.textContent ?? '')).map((b) => b.textContent)).toEqual(['Отменить', 'Удалить']);
    await userEvent.click(within(dlg).getByRole('button', { name: 'Отменить' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await api.listComments(ID)).toHaveLength(1);

    await userEvent.click(link(screen.getByTestId('feed-entry'), 'Удалить')!);
    dlg = await screen.findByRole('dialog', { name: 'Удаление комментария' });
    await userEvent.click(within(dlg).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(screen.queryByTestId('feed-entry')).not.toBeInTheDocument());
    expect(await api.listComments(ID)).toHaveLength(0);
    expect((await api.getTender(ID))!.commentsCount).toBe(0);
  });

  it('a status change can be edited or cleared, but has no «Удалить»', async () => {
    await api.setStatus(ID, 'excluded', { comment: 'причина' });
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    expect(link(e, 'Удалить')).toBeNull();
    await userEvent.click(link(e, 'Изменить')!);
    await userEvent.clear(within(e).getByRole('textbox', { name: 'Текст комментария' }));
    await userEvent.click(within(e).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(screen.getByTestId('feed-entry')).toHaveTextContent('изменено'));
    expect((await api.listComments(ID))[0]).toMatchObject({ kind: 'status_change', text: '', fromStatus: 'new', toStatus: 'excluded' });
    expect(screen.getByTestId('feed-entry')).toBeInTheDocument();
  });

  it('entries of other people and of the system have no «Изменить» / «Удалить»', async () => {
    await api.addComment(ID, 'чужой', 'Юлиана');
    const d = (await api.getTender(ID))!;
    expect(d.proposal.saved).toBeNull();
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    expect(link(e, 'Изменить')).toBeNull();
    expect(link(e, 'Удалить')).toBeNull();
  });

  it('system entries (КП saved) carry the author «Система» and no links', async () => {
    const t = (await api.getTender('tnd-07'))!;
    await api.saveProposal(t.id, { ...t.proposal.system, payment: 'postpay', deliveryDate: '2026-12-20', validUntil: '2026-12-31' });
    renderThemed(<CommentThread tenderId={t.id} />);
    const list = await entries();
    const e = list[list.length - 1];
    expect(e).toHaveTextContent('Система');
    expect(within(e).getByRole('group', { name: 'Система сменил статус с Новая на КП готово' })).toBeInTheDocument();
    expect(link(e, 'Изменить')).toBeNull();
    expect(link(e, 'Удалить')).toBeNull();
  });

  it('says so when a delete fails and keeps the entry', async () => {
    await api.addComment(ID, 'остаётся', 'Менеджер');
    const spy = jest.spyOn(api, 'deleteComment').mockRejectedValue(new Error('boom'));
    renderThemed(<CommentThread tenderId={ID} />);
    const [e] = await entries();
    await userEvent.click(link(e, 'Удалить')!);
    await userEvent.click(within(await screen.findByRole('dialog', { name: 'Удаление комментария' })).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({ type: 'error' })));
    expect(screen.getByTestId('feed-entry')).toBeInTheDocument();
    spy.mockRestore();
  });

  it('keeps the draft and refreshes the feed when a comment response is lost', async () => {
    const read = jest.spyOn(api, 'listComments');
    const send = jest.spyOn(api, 'addComment').mockRejectedValue(new MutationUncertainError('network'));
    renderThemed(<CommentThread tenderId={ID} />);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    const box = screen.getByRole('textbox', { name: 'Написать комментарий' });
    await userEvent.type(box, 'важный текст');
    await userEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({
      type: 'error',
      message: 'Отправка не подтверждена. Проверьте ленту перед повторной отправкой.',
    })));
    expect(box).toHaveValue('важный текст');
    expect(read).toHaveBeenCalledTimes(2);
    expect(send).toHaveBeenCalledTimes(1);
    read.mockRestore();
    send.mockRestore();
  });

  it('keeps an unsent comment and offers a read-only verification retry', async () => {
    const retry = jest.fn(async () => (await api.getTender(ID))!);
    const spy = jest.spyOn(api, 'addComment').mockRejectedValue(new MutationUnconfirmedError(retry));
    renderThemed(<CommentThread tenderId={ID} />);
    const box = screen.getByRole('textbox', { name: 'Написать комментарий' });
    await userEvent.type(box, 'важный текст');
    await userEvent.click(screen.getByRole('button', { name: 'Отправить' }));
    await waitFor(() => expect(mockNotify).toHaveBeenCalledWith(expect.objectContaining({
      type: 'error',
      title: 'Не удалось подтвердить',
      submitTitle: 'Повторить проверку',
    })));
    expect(box).toHaveValue('важный текст');
    const notice = mockNotify.mock.calls.at(-1)![0];
    await notice.onSubmit();
    expect(retry).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});
