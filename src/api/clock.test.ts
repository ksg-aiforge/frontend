import { DEFAULT_NOW, getNow } from './clock';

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
