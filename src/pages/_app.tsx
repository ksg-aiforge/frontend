import '@mantine/core/styles.css';
import '@fontsource-variable/onest';
import '../theme/tokens.css';
import type { AppProps } from 'next/app';
import { useState } from 'react';
import { MantineProvider } from '@mantine/core';
import { theme } from '../theme/theme';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

export default function App({ Component, pageProps }: AppProps) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <MantineProvider theme={theme}>
        <Component {...pageProps} />
      </MantineProvider>
    </QueryClientProvider>
  );
}
