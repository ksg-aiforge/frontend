import { formatMsk, formatRub } from './format';

describe('formatRub', () => {
  it('absent', () => expect(formatRub(null, 'absent')).toBe('нет НМЦ'));
  it('known', () => expect(formatRub(1250000, 'known')).toBe('1 250 000 ₽'));
  it('unverified is marked', () => expect(formatRub(1000, 'unverified')).toContain('не подтверждена'));
});

describe('formatMsk', () => {
  it('verified', () =>
    expect(formatMsk('2026-11-30T10:00:00Z', true)).toBe('30.11.2026, 13:00 МСК'));
  it('unverified', () =>
    expect(formatMsk('2026-11-30T10:00:00Z', false).endsWith('МСК (пояс не подтверждён)')).toBe(true));
  it('rolls over midnight into next Moscow day', () =>
    expect(formatMsk('2026-11-30T22:30:00Z', true)).toBe('01.12.2026, 01:30 МСК'));
});
