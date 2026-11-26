import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { notifications } from '@mantine/notifications';
import { ThemeProvider } from '@/ui/theme-provider';
import { AddRequestModal } from './AddRequestModal';

function setup() {
  const onClose = jest.fn();
  render(
    <ThemeProvider>
      <AddRequestModal opened onClose={onClose} />
    </ThemeProvider>,
  );
  return { onClose, dialog: screen.getByRole('dialog') };
}

describe('AddRequestModal', () => {
  it('has the fields in the agreed order, a dropzone and both buttons', () => {
    const { dialog } = setup();
    const labels = within(dialog)
      .getAllByText(/^(URL страницы размещения|Номер и название|Вендор|Заказчик|Срок подачи)/)
      .map((e) => e.textContent!.replace(/\s*\*$/, ''));
    expect(labels).toEqual(['URL страницы размещения', 'Номер и название', 'Вендор', 'Заказчик', 'Срок подачи']);
    expect(within(dialog).getByText(/Перетащите файл/)).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Сохранить' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Отменить' })).toBeInTheDocument();
  });

  it('does not close and shows every required-field error on an empty save', async () => {
    const show = jest.spyOn(notifications, 'show');
    const { onClose, dialog } = setup();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    for (const msg of [
      'Введите ссылку на страницу размещения',
      'Введите номер и название',
      'Выберите вендора',
      'Введите заказчика',
      'Выберите срок подачи',
    ]) {
      expect(await within(dialog).findByText(msg)).toBeInTheDocument();
    }
    expect(onClose).not.toHaveBeenCalled();
    expect(show).not.toHaveBeenCalled();
    show.mockRestore();
  });

  it('rejects a link that is not http(s)', async () => {
    const { onClose, dialog } = setup();
    await userEvent.type(within(dialog).getByLabelText(/URL страницы размещения/), 'javascript:alert(1)');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    expect(await within(dialog).findByText('Ссылка должна начинаться с http:// или https://')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes with a notification once the required fields are valid', async () => {
    const show = jest.spyOn(notifications, 'show');
    const { onClose, dialog } = setup();
    await userEvent.type(within(dialog).getByLabelText(/URL страницы размещения/), 'https://example.test/lot/1');
    await userEvent.type(within(dialog).getByLabelText(/Номер и название/), '123 Лицензии');
    await userEvent.click(within(dialog).getByLabelText(/Вендор/));
    await userEvent.click(await screen.findByRole('option', { name: 'Kaspersky', hidden: true }));
    await userEvent.type(within(dialog).getByLabelText(/Заказчик/), 'ООО Ромашка');
    await userEvent.click(within(dialog).getByLabelText(/Срок подачи/));
    const day = await screen.findAllByRole('button', { name: /^\d+ .* \d{4}$/ });
    await userEvent.click(day[10]);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(show).toHaveBeenCalledTimes(1);
    show.mockRestore();
  });

  it('closes on «Отменить» without a notification', async () => {
    const show = jest.spyOn(notifications, 'show');
    const { onClose, dialog } = setup();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отменить' }));
    expect(onClose).toHaveBeenCalled();
    expect(show).not.toHaveBeenCalled();
    show.mockRestore();
  });
});
