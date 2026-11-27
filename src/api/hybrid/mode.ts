export type DataMode = 'fixtures' | 'read-v1' | 'work-v1';

export function dataMode(): DataMode {
  const configured = process.env.NEXT_PUBLIC_DATA_MODE;
  if (configured === 'read-v1' || configured === 'work-v1') return configured;
  return 'fixtures';
}

/** Reads the public deployment marker immediately before a mutation. */
export async function assertCurrentMode(): Promise<void> {
  const mode = dataMode();
  if (mode === 'fixtures') return;
  const response = await fetch('/data-mode.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Не удалось проверить режим выпуска. Повторите проверку чтением.');
  const marker = (await response.json()) as { mode?: string };
  if (marker.mode !== mode) throw new Error('Режим выпуска изменился. Перезагрузите страницу перед отправкой.');
}
