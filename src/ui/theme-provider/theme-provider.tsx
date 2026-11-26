import { MantineProvider } from '@mantine/core';
import { theme } from './theme';

import '@fontsource-variable/onest';
import '@fontsource/jetbrains-mono/400';
import '@fontsource/jetbrains-mono/500';
import '@mantine/core/styles.layer.css';
import '@mantine/dates/styles.css';
// Deviation: Next 13 pages router only allows first-party global CSS from _app; global.css is imported there.
import '@mantine/notifications/styles.css';
import '@mantine/dropzone/styles.css';
// Слои react-pdf: text-layer должен ложиться поверх канваса (position:absolute),
// иначе распознанный текст рендерится отдельным блоком под картинкой-страницей.
import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';

import { Notifications } from '@mantine/notifications';
import { cssVariablesResolver } from './cssVariableResolver';

export function ThemeProvider(props: { children: React.ReactNode }) {
  return (
    <MantineProvider theme={theme} cssVariablesResolver={cssVariablesResolver}>
      <Notifications position="bottom-center" autoClose={5000} />
      {props.children}
    </MantineProvider>
  );
}
