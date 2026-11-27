import type { AppProps } from 'next/app';
import { useState } from 'react';
import { ModalsProvider } from '@mantine/modals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ConfirmationModal } from '@/ui/confirmation-modal';
import { ThemeProvider } from '@/ui/theme-provider';
import '@/ui/theme-provider/global.css';

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ModalsProvider modals={{ confirmationModal: ConfirmationModal }}>
          <Component {...pageProps} />
        </ModalsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
