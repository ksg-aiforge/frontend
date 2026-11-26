import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/ui/theme-provider';
import { TendersPage } from '@/pages/tenders';

jest.mock('next/router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), isReady: true, query: {}, pathname: '/tenders' }),
}));
import { ru } from '@/i18n/ru';

describe('tenders page smoke', () => {
  it('renders the list title', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ThemeProvider>
          <TendersPage />
        </ThemeProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByRole('heading', { name: ru.list.title })).toBeInTheDocument();
  });
});
