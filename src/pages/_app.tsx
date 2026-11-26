import type { AppProps } from 'next/app';
import { useState } from 'react';
import { ModalsProvider } from '@mantine/modals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/ui/theme-provider';
import '@/ui/theme-provider/global.css';
// After ThemeProvider so the round-1 overrides in tokens.css win over ui/theme-provider/global.css.
import '../theme/tokens.css';

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ModalsProvider>
          <Component {...pageProps} />
        </ModalsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
