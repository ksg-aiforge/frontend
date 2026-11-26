/** Demo day: all fixture deadlines are relative to this instant. */
export const DEFAULT_NOW = new Date('2026-12-02T09:00:00+03:00');

/**
 * `?now=<ISO>` overrides the clock. Hooks must apply it only after mount
 * (server and first client render use DEFAULT_NOW to avoid a hydration mismatch).
 */
export function getNow(search: string): Date {
  const raw = new URLSearchParams(search).get('now');
  if (!raw) return DEFAULT_NOW;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? DEFAULT_NOW : d;
}
