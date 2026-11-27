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
export class MutationUnconfirmedError<T = unknown> extends Error {
  constructor(readonly retry: () => Promise<T>) {
    super('Не удалось подтвердить сохранение. Повторите проверку чтением.');
    this.name = 'MutationUnconfirmedError';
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

/** Rejects when the signal aborts even if a test double or a stalled response body ignores `AbortSignal`. */
export function withAbortSignal<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  if (signal.aborted) return Promise.reject(new DOMException('aborted', 'AbortError'));
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
}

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

function requestHeaders(hasBody = false): Record<string, string> {
  return {
    // URL-encoded UTF-8, as the backend expects (ТЗ R-02).
    'X-User-Name': encodeURIComponent(CURRENT_USER),
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
  };
}

export async function fetchBlob(
  path: string, query: Query, mediaType: string, timeoutMs: number,
): Promise<{ blob: Blob; disposition: string | null }> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const response = await withAbortSignal(fetch(apiBase() + path + queryString(query), {
      signal: ctl.signal,
      headers: requestHeaders(),
    }), ctl.signal);
    if (!response.ok) throw new ApiError(response.status, 'error', `HTTP ${response.status}`);
    const contentType = response.headers.get('Content-Type')?.split(';', 1)[0].trim().toLowerCase();
    if (contentType !== mediaType) throw new FallbackSignal('invalid', 'unexpected download media type');
    const blob = await withAbortSignal(response.blob(), ctl.signal);
    if (blob.size === 0) throw new FallbackSignal('invalid', 'empty download');
    return { blob, disposition: response.headers.get('Content-Disposition') };
  } finally {
    clearTimeout(timer);
  }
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
  try {
    let res: Response;
    try {
      res = await withAbortSignal(fetch(apiBase() + path + queryString(opts.query), {
        method,
        signal: ctl.signal,
        headers: requestHeaders(opts.body !== undefined),
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      }), ctl.signal);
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
        const j = (await withAbortSignal(res.json(), ctl.signal)) as { code?: string; message?: string };
        code = j.code ?? code;
        message = j.message ?? message;
      } catch {
        // The explicit HTTP status is authoritative even if its optional error body is invalid or stalls.
      }
      throw new ApiError(res.status, code, message);
    }
    if (res.status === 204) return undefined;
    try {
      return await withAbortSignal(res.json(), ctl.signal);
    } catch {
      const reason = ctl.signal.aborted ? 'timeout' : 'invalid';
      if (opts.mutation) throw new MutationUncertainError(reason, 'response is not valid JSON');
      throw new FallbackSignal(reason, 'response is not valid JSON');
    }
  } finally {
    clearTimeout(timer);
  }
}
