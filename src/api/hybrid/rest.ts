import { CURRENT_USER } from '@/domain/author';

/** The server cannot answer this call here and now: the hybrid adapter goes on with the mock for this method. */
export class FallbackSignal extends Error {
  constructor(readonly reason: 'not_implemented' | 'network' | 'timeout' | 'invalid', message?: string) {
    super(message ?? reason);
    this.name = 'FallbackSignal';
  }
}

/** A mutation may have reached the server; it must be verified by a direct read, never replayed locally. */
export class MutationUncertainError extends Error {
  constructor(readonly reason: 'network' | 'timeout' | 'invalid', message?: string) {
    super(message ?? reason);
  }
}

/** The follow-up GET completed but cannot prove that this particular command was committed. */
export class MutationUnconfirmedError extends Error {
  constructor() {
    super('Не удалось подтвердить сохранение. Повторите проверку чтением.');
  }
}

/** A real answer of the server that says no (400, 403, 404, 409, 5xx other than 501): shown to the user, never replaced by the mock. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

export const REQUEST_TIMEOUT_MS = 3000;
const PREFIX = '/api/v1';

/** `NEXT_PUBLIC_API_URL` is the origin (or already ends with `/api/v1`); the prefix is added once. */
export function apiBase(): string {
  const url = (process.env.NEXT_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
  return url.endsWith(PREFIX) ? url : url + PREFIX;
}

export type Query = Record<string, string | number | boolean | undefined | (string | number)[]>;

function queryString(query?: Query): string {
  if (!query) return '';
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) v.forEach((x) => p.append(k, String(x)));
    else p.append(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

/**
 * One REST call. 501, a network error and a timeout (3 s) throw `FallbackSignal`; any other failed status throws `ApiError`.
 * Resolves with the parsed JSON, or `undefined` for 204.
 */
export async function call(
  method: string,
  path: string,
  opts: { query?: Query; body?: unknown; mutation?: boolean } = {},
): Promise<unknown> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), REQUEST_TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(apiBase() + path + queryString(opts.query), {
      method,
      signal: ctl.signal,
      headers: {
        // URL-encoded UTF-8, as the backend expects (ТЗ R-02).
        'X-User-Name': encodeURIComponent(CURRENT_USER),
        ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e) {
    const reason = ctl.signal.aborted ? 'timeout' : 'network';
    if (opts.mutation) throw new MutationUncertainError(reason, e instanceof Error ? e.message : undefined);
    throw new FallbackSignal(reason, e instanceof Error ? e.message : undefined);
  }
  if (res.status === 501) throw new FallbackSignal('not_implemented');
  if (!res.ok) {
    let code = 'error';
    let message = `HTTP ${res.status}`;
    try {
      const j = (await res.json()) as { code?: string; message?: string };
      code = j.code ?? code;
      message = j.message ?? message;
    } catch {
      // not JSON
    }
    throw new ApiError(res.status, code, message);
  }
  if (res.status === 204) {
    clearTimeout(timer);
    return undefined;
  }
  try {
    const value = await res.json();
    clearTimeout(timer);
    return value;
  } catch {
    if (opts.mutation) throw new MutationUncertainError(ctl.signal.aborted ? 'timeout' : 'invalid', 'response is not JSON');
    throw new FallbackSignal('invalid', 'response is not JSON');
  } finally {
    clearTimeout(timer);
  }
}
