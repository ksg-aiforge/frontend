import { FIXTURES } from '@/fixtures/load';

/** Demo day: the fixture snapshot instant (`snapshotAt` of tenders.json); all fixture deadlines are relative to it. */
export const DEFAULT_NOW = FIXTURES.snapshotAt;

/** `?now=<ISO>` value, or null when it is absent or not a date. */
export function nowOverride(search: string): Date | null {
  const raw = new URLSearchParams(search).get('now');
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * `?now=<ISO>` overrides the clock. Hooks must apply it only after mount
 * (server and first client render use DEFAULT_NOW to avoid a hydration mismatch).
 */
export function getNow(search: string): Date {
  return nowOverride(search) ?? DEFAULT_NOW;
}

/**
 * Live-API clock (ТЗ F-7): the server sends its time (`now`, ISO UTC) in list and detail answers; the offset against the
 * browser clock is kept here, so the app's «now» is the server time plus the time elapsed since. Without a server `now`
 * the offset stays unknown and the app keeps the snapshot clock.
 */
let serverOffsetMs: number | null = null;
const listeners = new Set<() => void>();

/** Takes the `now` of a server answer; returns false (nothing changes) when it is absent or not a date. */
export function observeServerNow(value: unknown, localNowMs: number = Date.now()): boolean {
  if (typeof value !== 'string') return false;
  const server = new Date(value).getTime();
  if (Number.isNaN(server)) return false;
  const offset = server - localNowMs;
  const changed = serverOffsetMs === null || Math.abs(serverOffsetMs - offset) > 1000;
  // Small jitter between answers is kept out, so subscribers are not woken on every response.
  if (changed) {
    serverOffsetMs = offset;
    listeners.forEach((l) => l());
  }
  return true;
}

/** The answer's top-level `now`, when the body is an object that has one. */
export function observeServerNowOf(json: unknown): boolean {
  return typeof json === 'object' && json !== null && observeServerNow((json as { now?: unknown }).now);
}

/** Server time right now (server `now` + elapsed time), or null while no server `now` has been seen. */
export function serverNow(localNowMs: number = Date.now()): Date | null {
  return serverOffsetMs === null ? null : new Date(localNowMs + serverOffsetMs);
}

export function subscribeServerClock(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Forgets the server offset (tests, and a switch back to the snapshot clock). */
export function resetServerClock(): void {
  serverOffsetMs = null;
}
