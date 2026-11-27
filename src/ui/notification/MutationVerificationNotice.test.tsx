import { act, render, waitFor } from '@testing-library/react';
import { notifications } from '@mantine/notifications';
import { withMutationVerification } from '@/api/hybrid/verification';
import { MutationVerificationNotice } from '@/api/hybrid/MutationVerificationNotice';

jest.mock('@mantine/notifications', () => ({
  notifications: { show: jest.fn(), hide: jest.fn() },
}));

it('shows the explicit checking message while an uncertain mutation is verified', async () => {
  let finish!: () => void;
  render(<MutationVerificationNotice />);
  let check!: Promise<void>;
  act(() => {
    check = withMutationVerification(() => new Promise<void>((resolve) => (finish = resolve)));
  });
  await waitFor(() => expect(notifications.show).toHaveBeenCalledWith(expect.objectContaining({
    message: 'Проверяем, сохранилось ли изменение',
    autoClose: false,
  })));
  await act(async () => {
    finish();
    await check;
  });
  await waitFor(() => expect(notifications.hide).toHaveBeenCalled());
});
