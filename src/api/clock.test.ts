import { DEFAULT_NOW, getNow, observeServerNow, observeServerNowOf, resetServerClock, serverNow } from './clock';

describe('getNow', () => {
  it('falls back to DEFAULT_NOW for garbage', () => {
    expect(getNow('?now=garbage')).toEqual(DEFAULT_NOW);
  });
  it('falls back to DEFAULT_NOW without the parameter', () => {
    expect(getNow('')).toEqual(DEFAULT_NOW);
    expect(getNow('?foo=1')).toEqual(DEFAULT_NOW);
  });
  it('reads a valid ISO instant', () => {
    expect(getNow('?now=2026-12-03T00:00:00Z')).toEqual(new Date('2026-12-03T00:00:00Z'));
  });
  it('DEFAULT_NOW is the demo day 09:00 Moscow', () => {
    expect(DEFAULT_NOW.toISOString()).toBe('2026-12-02T06:00:00.000Z');
  });
});

describe('server clock', () => {
  beforeEach(() => resetServerClock());

  it('is unknown until a server now is seen: the snapshot clock stays', () => {
    expect(serverNow()).toBeNull();
    expect(observeServerNow(undefined)).toBe(false);
    expect(observeServerNow('not a date')).toBe(false);
    expect(observeServerNowOf({ items: [] })).toBe(false);
    expect(observeServerNowOf(null)).toBe(false);
    expect(serverNow()).toBeNull();
  });

  it('is the server time plus the time elapsed since the answer', () => {
    // Server says 12:00:00Z while the browser clock reads 10:00:00Z: offset +2 h.
    const local = Date.parse('2026-12-02T10:00:00Z');
    expect(observeServerNow('2026-12-02T12:00:00Z', local)).toBe(true);
    expect(serverNow(local)?.toISOString()).toBe('2026-12-02T12:00:00.000Z');
    expect(serverNow(local + 90_000)?.toISOString()).toBe('2026-12-02T12:01:30.000Z');
  });

  it('reads the top-level now of an answer and ignores a later bad value', () => {
    const local = Date.parse('2026-12-02T10:00:00Z');
    expect(observeServerNowOf({ items: [], now: '2026-12-02T10:00:05Z' })).toBe(true);
    const before = serverNow(local)?.getTime();
    expect(observeServerNow('garbage', local)).toBe(false);
    expect(serverNow(local)?.getTime()).toBe(before);
  });
});
