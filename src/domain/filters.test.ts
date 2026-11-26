import { applyFilters, isEligible, sortTenders } from './filters';
import { normalizeNmc, type ScoreFactor } from '@/model/tender';
import { makeTender } from '@/test/factory';

const now = new Date('2026-12-02T06:00:00Z');
const f = (code: ScoreFactor['code'], passed: boolean | null): ScoreFactor => ({
  code,
  label: code,
  passed,
});

const a = makeTender({
  id: 'a',
  title: 'Антивирус Касперский',
  customer: { name: 'Мэрия' },
  listings: [{ source: 'tektorg', number: 'T-1', url: 'u' }],
  status: 'new',
  priority: 'high',
  score: 90,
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
  priority: 'low',
  score: 20,
  deadlineAt: '2026-12-02T20:00:00Z',
  nmc: normalizeNmc({ amountRub: 2000000 }),
  vendors: ['drweb'],
  publishedAt: '2026-11-20T01:00:00Z',
});
const c = makeTender({
  id: 'c',
  title: 'Без цены',
  status: 'quote_ready',
  priority: 'medium',
  score: 50,
  deadlineAt: '2026-12-05T10:00:00Z',
  nmc: normalizeNmc({ amountRub: 0 }),
  vendors: ['other'],
  scoreFactors: [
    f('nmc_limit', true),
    f('simplified_submission', true),
    f('not_smb_only', true),
  ],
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
  it('priority', () => expect(ids(applyFilters(all, { priority: ['medium'] }, now))).toEqual(['c']));
  it('deadlineFrom', () =>
    expect(ids(applyFilters(all, { deadlineFrom: '2026-12-06T00:00:00Z' }, now))).toEqual(['a']));
  it('deadlineTo', () =>
    expect(ids(applyFilters(all, { deadlineTo: '2026-12-03T00:00:00Z' }, now))).toEqual(['b']));
  it('nmcMin excludes absent', () =>
    expect(ids(applyFilters(all, { nmcMin: 1000000 }, now))).toEqual(['b']));
  it('nmcMax excludes absent', () =>
    expect(ids(applyFilters(all, { nmcMax: 1000000 }, now))).toEqual(['a']));
  it('vendor', () => expect(ids(applyFilters(all, { vendor: ['drweb'] }, now))).toEqual(['b']));
  it('onlyEligible', () => expect(ids(applyFilters(all, { onlyEligible: true }, now))).toEqual(['c']));
  it('quick newToday', () => expect(ids(applyFilters(all, { quick: 'newToday' }, now))).toEqual(['a']));
  it('quick burning', () => expect(ids(applyFilters(all, { quick: 'burning' }, now))).toEqual(['b']));
  it('quick review', () => expect(ids(applyFilters(all, { quick: 'review' }, now))).toEqual(['c']));
  it('empty result', () => expect(applyFilters(all, { text: 'нет такого' }, now)).toEqual([]));
});

describe('sortTenders', () => {
  it('default: priority then deadline', () => {
    const d = makeTender({ id: 'd', priority: 'high', score: 90, deadlineAt: '2026-12-04T00:00:00Z' });
    expect(ids(sortTenders([b, a, c, d], null, now))).toEqual(['d', 'a', 'c', 'b']);
  });
  it('column sort by nmc desc, absent last', () =>
    expect(ids(sortTenders(all, { key: 'nmc', dir: 'desc' }, now))).toEqual(['b', 'a', 'c']));
  it('column sort by deadline asc', () =>
    expect(ids(sortTenders(all, { key: 'deadline', dir: 'asc' }, now))).toEqual(['b', 'c', 'a']));
  it('does not mutate input', () => {
    const input = [b, a];
    sortTenders(input, null, now);
    expect(ids(input)).toEqual(['b', 'a']);
  });
});

describe('isEligible', () => {
  const ok = [f('nmc_limit', true), f('simplified_submission', true), f('not_smb_only', true)];
  it('true when all three pass', () => expect(isEligible(makeTender({ scoreFactors: ok }))).toBe(true));
  it('false when a factor is false', () =>
    expect(
      isEligible(makeTender({ scoreFactors: [f('nmc_limit', false), ...ok.slice(1)] })),
    ).toBe(false));
  it('false when a factor is null', () =>
    expect(
      isEligible(makeTender({ scoreFactors: [...ok.slice(0, 2), f('not_smb_only', null)] })),
    ).toBe(false));
  it('false when a factor is missing', () =>
    expect(isEligible(makeTender({ scoreFactors: ok.slice(0, 2) }))).toBe(false));
  it('false for absent НМЦ (nmc_limit passed null)', () =>
    expect(
      isEligible(
        makeTender({
          nmc: normalizeNmc({ amountRub: 0, state: 'known' }),
          scoreFactors: [f('nmc_limit', null), ...ok.slice(1)],
        }),
      ),
    ).toBe(false));
});
