import { useState } from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/api';
import { ThemeProvider } from '@/ui/theme-provider';
import { useTender } from '@/hooks/useTender';
import { CommentThread } from '@/features/comments/CommentThread';
import { CommentsDrawer } from './comments-drawer';
import { CommentsButton } from './comments-button';
import { ru } from '@/i18n/ru';

const IDS = ['tnd-05', 'tnd-06'];

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );
}

function Count({ id, onClick, active }: { id: string; onClick: () => void; active: boolean }) {
  const { data } = useTender(id);
  return data ? <CommentsButton count={data.commentsCount} label={ru.comments.openLabel(data.commentsCount)} active={active} onClick={onClick} /> : null;
}

/** Mimics the list: one icon per row, a toggle owned by the "cell". */
function Harness() {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div>
      {IDS.map((id) => (
        <div key={id} data-row={id}>
          <Count id={id} active={openId === id} onClick={() => setOpenId((cur) => (cur === id ? null : id))} />
        </div>
      ))}
      <button>outside</button>
      <CommentsDrawer
        title={ru.comments.title}
        closeLabel={ru.comments.close}
        opened={openId !== null}
        onClose={() => setOpenId(null)}
        ignoreOutsideSelector="[data-comments-button]"
      >
        <CommentThread key={openId ?? IDS[0]} tenderId={openId ?? IDS[0]} />
      </CommentsDrawer>
    </div>
  );
}

const drawer = () => screen.getByTestId('comments-drawer');
const isOpen = () => drawer().hasAttribute('data-opened');

beforeEach(async () => {
  window.history.pushState({}, '', '/');
  await api.resetDemo();
  // Fixtures carry no comments: seed some, in order.
  for (const t of ['один', 'два', 'три']) await api.addComment('tnd-05', t, 'Юлиана');
  await api.addComment('tnd-06', 'чужой', 'Юлиана');
});

describe('CommentsDrawer', () => {
  it('is closed until opened, then opens from the icon', async () => {
    wrap(<Harness />);
    const icons = await screen.findAllByRole('button', { name: /Комментарии:/ });
    expect(isOpen()).toBe(false);
    fireEvent.click(icons[0]);
    expect(isOpen()).toBe(true);
    expect(within(drawer()).getByText('Комментарии')).toBeInTheDocument();
  });

  it('closes by the cross, an outside click and Esc', async () => {
    wrap(<Harness />);
    const icons = await screen.findAllByRole('button', { name: /Комментарии:/ });
    fireEvent.click(icons[0]);
    fireEvent.click(within(drawer()).getByRole('button', { name: 'Закрыть' }));
    expect(isOpen()).toBe(false);

    fireEvent.click(icons[0]);
    fireEvent.mouseDown(screen.getByText('outside'));
    expect(isOpen()).toBe(false);

    fireEvent.click(icons[0]);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(isOpen()).toBe(false);
  });

  it('the outside click that closes the drawer does not also act on what is under it', async () => {
    const onRow = jest.fn();
    wrap(
      <>
        <button data-testid="under" onClick={onRow}>
          row
        </button>
        <Harness />
      </>,
    );
    const icons = await screen.findAllByRole('button', { name: /Комментарии:/ });
    fireEvent.click(icons[0]);
    const under = screen.getByTestId('under');
    fireEvent.mouseDown(under);
    fireEvent.click(under);
    expect(isOpen()).toBe(false);
    expect(onRow).not.toHaveBeenCalled();
    // Only that one click: the next one goes through.
    fireEvent.click(under);
    expect(onRow).toHaveBeenCalledTimes(1);
  });

  it('a click inside the panel does not close it', async () => {
    wrap(<Harness />);
    const icons = await screen.findAllByRole('button', { name: /Комментарии:/ });
    fireEvent.click(icons[0]);
    fireEvent.mouseDown(within(drawer()).getByText('Комментарии'));
    expect(isOpen()).toBe(true);
  });

  it('the same icon toggles it off, another row switches the tender', async () => {
    wrap(<Harness />);
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Комментарии:/ })).toHaveLength(2));
    const icons = screen.getAllByRole('button', { name: /Комментарии:/ });
    fireEvent.click(icons[0]);
    fireEvent.mouseDown(icons[0]); // outside handler must ignore the icon
    fireEvent.click(icons[0]);
    expect(isOpen()).toBe(false);

    fireEvent.click(icons[0]);
    const first = await within(drawer()).findAllByTestId('feed-entry');
    const firstText = first.map((n) => n.textContent);
    fireEvent.mouseDown(icons[1]);
    fireEvent.click(icons[1]);
    expect(isOpen()).toBe(true);
    const expected = await api.listComments('tnd-06');
    await waitFor(() => expect(within(drawer()).queryAllByTestId('feed-entry')).toHaveLength(expected.length));
    expect(within(drawer()).queryAllByTestId('feed-entry').map((n) => n.textContent)).not.toEqual(firstText);
  });

  it('the icon click does not reach the row', async () => {
    const onRow = jest.fn();
    wrap(
      <div onClick={onRow}>
        <CommentsButton count={3} label="Комментарии: 3" onClick={() => undefined} />
      </div>,
    );
    fireEvent.click(screen.getByRole('button'));
    expect(onRow).not.toHaveBeenCalled();
  });
});

describe('CommentThread', () => {
  it('lists messages oldest first and scrolls to the bottom', async () => {
    const spy = jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(777);
    const expected = await api.listComments('tnd-05');
    expect(expected.map((m) => m.text)).toEqual(['один', 'два', 'три']);
    wrap(<CommentThread tenderId="tnd-05" />);
    const items = await screen.findAllByTestId('feed-entry');
    expect(items.map((n) => n.lastElementChild?.textContent)).toEqual(expected.map((m) => m.text));
    await waitFor(() => expect(screen.getByTestId('comment-messages').scrollTop).toBe(777));
    spy.mockRestore();
  });

  it('sends by Enter, appends, clears the input, scrolls and updates the count', async () => {
    const spy = jest.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(100);
    wrap(
      <>
        <Count id="tnd-05" active={false} onClick={() => undefined} />
        <CommentThread tenderId="tnd-05" />
      </>,
    );
    const before = (await api.listComments('tnd-05')).length;
    await screen.findAllByRole('button', { name: `Комментарии: ${before}` });
    const input = screen.getByPlaceholderText('Написать комментарий') as HTMLTextAreaElement;

    fireEvent.change(input, { target: { value: 'первая\nстрока' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });
    expect(input.value).toBe('первая\nстрока'); // Shift+Enter is a newline, nothing sent
    expect(await api.listComments('tnd-05')).toHaveLength(before);

    fireEvent.change(input, { target: { value: 'новый комментарий' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(screen.getAllByTestId('feed-entry')).toHaveLength(before + 1));
    await waitFor(() => expect(input.value).toBe(''));
    expect(screen.getAllByTestId('feed-entry')).toHaveLength(before + 1);
    expect(screen.getAllByTestId('feed-entry').at(-1)).toHaveTextContent('новый комментарий');
    await screen.findByRole('button', { name: `Комментарии: ${before + 1}` });
    spy.mockRestore();
  });

  it('does not send an empty message', async () => {
    wrap(<CommentThread tenderId="tnd-05" />);
    const before = (await api.listComments('tnd-05')).length;
    await screen.findAllByTestId('feed-entry');
    const input = screen.getByPlaceholderText('Написать комментарий');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(screen.getByRole('button', { name: 'Отправить' })).toBeDisabled();
    expect(await api.listComments('tnd-05')).toHaveLength(before);
  });
});
