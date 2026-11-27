import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ModalsProvider } from '@mantine/modals';
import { UI_MODALS } from '@/ui/modals';
import { ThemeProvider } from '@/ui/theme-provider';

/** Like renderUi, but inside the ported Dealmate theme (the ported atoms read theme.other). */
export function renderThemed(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ModalsProvider modals={UI_MODALS}>{ui}</ModalsProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}
