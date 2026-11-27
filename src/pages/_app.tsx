import type { AppProps } from 'next/app';
import { useState } from 'react';
import { ModalsProvider } from '@mantine/modals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UI_MODALS } from '@/ui/modals';
import { ThemeProvider } from '@/ui/theme-provider';
import '@/ui/theme-provider/global.css';
import { MutationVerificationNotice } from '@/api/hybrid/MutationVerificationNotice';

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <MutationVerificationNotice />
        <ModalsProvider modals={UI_MODALS}>
          <Component {...pageProps} />
        </ModalsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
