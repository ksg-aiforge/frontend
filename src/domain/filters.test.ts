import { applyFilters, isEligible } from './filters';
import { normalizeNmc } from '@/model/tender';
import { makeTender } from '@/test/factory';

const now = new Date('2026-12-02T06:00:00Z');
const adm = (state: 'admitted' | 'excluded' | 'review') => ({ state, reason: 'r', conditions: [] });

const a = makeTender({
  id: 'a',
  title: 'Антивирус Касперский',
  customer: { name: 'Мэрия' },
  listings: [{ source: 'tektorg', number: 'T-1', url: 'u' }],
  status: 'new',
  deadlineAt: '2026-12-10T10:00:00Z',
  nmc: normalizeNmc({ amountRub: 500000 }),
  vendors: ['kaspersky'],
  publishedAt: '2026-12-02T01:00:00Z',
});
const b = makeTender({
  id: 'b',
  title: 'Серверы',
  customer: { name: 'Школа' },
  listings: [{ source: 'sber', number: 'S-2', url: 'u' }],
  status: 'review',
  admission: adm('excluded'),
  deadlineAt: '2026-12-02T20:00:00Z',
  nmc: normalizeNmc({ amountRub: 2000000 }),
  vendors: ['drweb'],
  publishedAt: '2026-11-20T01:00:00Z',
});
const c = makeTender({
  id: 'c',
  title: 'Без цены',
  status: 'new',
  quotePrep: 'final_review',
  admission: adm('review'),
  deadlineAt: '2026-12-05T10:00:00Z',
  nmc: normalizeNmc({ amountRub: 0 }),
  vendors: ['other'],
});
const all = [a, b, c];
const ids = (ts: { id: string }[]) => ts.map((t) => t.id);

describe('applyFilters', () => {
  it('empty filters keep all', () => expect(ids(applyFilters(all, {}, now))).toEqual(['a', 'b', 'c']));
  it('text by title', () => expect(ids(applyFilters(all, { text: 'касперск' }, now))).toEqual(['a']));
  it('text by customer', () => expect(ids(applyFilters(all, { text: 'школа' }, now))).toEqual(['b']));
  it('text by listing number', () => expect(ids(applyFilters(all, { text: 's-2' }, now))).toEqual(['b']));
  it('source', () => expect(ids(applyFilters(all, { source: ['sber'] }, now))).toEqual(['b']));
  it('status', () => expect(ids(applyFilters(all, { status: ['review'] }, now))).toEqual(['b']));
  it('admission', () => {
    expect(ids(applyFilters(all, { admission: ['excluded'] }, now))).toEqual(['b']);
    expect(ids(applyFilters(all, { admission: ['admitted', 'review'] }, now))).toEqual(['a', 'c']);
  });
  it('deadlineFrom instant', () =>
    expect(ids(applyFilters(all, { deadlineFrom: '2026-12-06T00:00:00Z' }, now))).toEqual(['a']));
  it('deadlineTo instant', () =>
    expect(ids(applyFilters(all, { deadlineTo: '2026-12-03T00:00:00Z' }, now))).toEqual(['b']));
  it('deadlineTo date-only is inclusive to end of Moscow day', () => {
    const in23 = makeTender({ id: 'x', deadlineAt: '2026-12-03T20:00:00Z' });
    const next = makeTender({ id: 'y', deadlineAt: '2026-12-03T21:30:00Z' });
    expect(ids(applyFilters([in23, next], { deadlineTo: '2026-12-03' }, now))).toEqual(['x']);
  });
  it('deadlineFrom date-only starts at Moscow midnight', () => {
    const before = makeTender({ id: 'x', deadlineAt: '2026-12-02T20:59:00Z' });
    const on = makeTender({ id: 'y', deadlineAt: '2026-12-02T21:00:00Z' });
    expect(ids(applyFilters([before, on], { deadlineFrom: '2026-12-03' }, now))).toEqual(['y']);
  });
  it('nmcMin excludes absent', () =>
    expect(ids(applyFilters(all, { nmcMin: 1000000 }, now))).toEqual(['b']));
  it('nmcMax excludes absent', () =>
    expect(ids(applyFilters(all, { nmcMax: 1000000 }, now))).toEqual(['a']));
  it('vendor', () => expect(ids(applyFilters(all, { vendor: ['drweb'] }, now))).toEqual(['b']));
  it('onlyEligible', () => expect(ids(applyFilters(all, { onlyEligible: true }, now))).toEqual(['a']));
  it('quick newToday', () => expect(ids(applyFilters(all, { quick: 'newToday' }, now))).toEqual(['a']));
  it('quick burning', () => expect(ids(applyFilters(all, { quick: 'burning' }, now))).toEqual(['b']));
  it('quick finalReview', () =>
    expect(ids(applyFilters(all, { quick: 'finalReview' }, now))).toEqual(['c']));
  it('empty result', () => expect(applyFilters(all, { text: 'нет такого' }, now)).toEqual([]));
});

describe('isEligible', () => {
  it('true only for admitted', () => {
    expect(isEligible(a)).toBe(true);
    expect(isEligible(b)).toBe(false);
    expect(isEligible(c)).toBe(false);
  });
});
