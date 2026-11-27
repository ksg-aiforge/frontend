import { withAbortSignal } from './rest';

export type DataMode = 'fixtures' | 'read-v1' | 'work-v1';

export const MODE_CHECK_TIMEOUT_MS = 3000;

export class DeploymentModeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DeploymentModeError';
  }
}

export function dataMode(): DataMode {
  if (!(process.env.NEXT_PUBLIC_API_URL ?? '').trim()) return 'fixtures';
  const configured = process.env.NEXT_PUBLIC_DATA_MODE;
  if (configured === 'read-v1' || configured === 'work-v1') return configured;
  return 'read-v1';
}

/** Reads the public deployment marker immediately before a mutation. */
export async function assertCurrentMode(): Promise<void> {
  const mode = dataMode();
  if (mode === 'fixtures') return;
  const origin = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), MODE_CHECK_TIMEOUT_MS);
  try {
    const response = await withAbortSignal(fetch(new URL('/data-mode.json', origin), {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: ctl.signal,
    }), ctl.signal);
    if (!response.ok) {
      throw new DeploymentModeError('Не удалось проверить версию приложения. Изменение не отправлено. Перезагрузите страницу.');
    }
    const marker = (await withAbortSignal(response.json(), ctl.signal)) as { mode?: string };
    if (marker.mode !== mode) {
      throw new DeploymentModeError('Версия приложения обновилась. Перезагрузите страницу перед отправкой изменения.');
    }
  } catch (error) {
    if (error instanceof DeploymentModeError) throw error;
    throw new DeploymentModeError('Не удалось проверить версию приложения. Изменение не отправлено. Перезагрузите страницу.');
  } finally {
    clearTimeout(timer);
  }
}
