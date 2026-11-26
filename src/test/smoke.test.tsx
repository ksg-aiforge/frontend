import { render, screen } from '@testing-library/react';
import { MantineProvider } from '@mantine/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TendersPage } from '@/pages/tenders';

jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), isReady: true, query: {}, pathname: '/tenders' }),
}));
import { ru } from '@/i18n/ru';

describe('tenders page smoke', () => {
  it('renders the list title', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MantineProvider>
          <TendersPage />
        </MantineProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('heading', { name: ru.list.title })).toBeInTheDocument();
  });
});
