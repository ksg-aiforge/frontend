import { applyFilters } from './filters';
import { normalizeNmc } from '@/model/tender';
import { makeTender } from '@/test/factory';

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
  status: 'excluded',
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
  it('hides only positive no-match results by default', () => {
    const rows = [
      makeTender({ id: 'found', productState: 'found' }),
      makeTender({ id: 'none', productState: 'not_found' }),
      makeTender({ id: 'review', productState: 'review' }),
      makeTender({ id: 'pending', productState: 'not_calculated' }),
    ];
    expect(ids(applyFilters(rows, {}))).toEqual(['found', 'review', 'pending']);
    expect(ids(applyFilters(rows, { includeUnmatchedProducts: true }))).toEqual(['found', 'none', 'review', 'pending']);
  });
  it('empty filters keep all', () => expect(ids(applyFilters(all, {}))).toEqual(['a', 'b', 'c']));
  it('text by title', () => expect(ids(applyFilters(all, { text: 'касперск' }))).toEqual(['a']));
  it('text by customer', () => expect(ids(applyFilters(all, { text: 'школа' }))).toEqual(['b']));
  it('text by listing number', () => expect(ids(applyFilters(all, { text: 's-2' }))).toEqual(['b']));
  it('source', () => expect(ids(applyFilters(all, { source: ['sber'] }))).toEqual(['b']));
  it('status', () => expect(ids(applyFilters(all, { status: ['excluded'] }))).toEqual(['b']));
  it('does not filter by admission: it is only data for the Анализ block', () => {
    expect(ids(applyFilters(all, {}))).toEqual(['a', 'b', 'c']);
  });
  it('hides archived tenders unless includeArchived', () => {
    const old = makeTender({ id: 'old', archived: true });
    const list = [a, old];
    expect(ids(applyFilters(list, {}))).toEqual(['a']);
    expect(ids(applyFilters(list, { includeArchived: false }))).toEqual(['a']);
    expect(ids(applyFilters(list, { includeArchived: true }))).toEqual(['a', 'old']);
  });
  it('deadlineFrom instant', () =>
    expect(ids(applyFilters(all, { deadlineFrom: '2026-12-06T00:00:00Z' }))).toEqual(['a']));
  it('deadlineTo instant', () =>
    expect(ids(applyFilters(all, { deadlineTo: '2026-12-03T00:00:00Z' }))).toEqual(['b']));
  it('deadlineTo date-only is inclusive to end of Moscow day', () => {
    const in23 = makeTender({ id: 'x', deadlineAt: '2026-12-03T20:00:00Z' });
    const next = makeTender({ id: 'y', deadlineAt: '2026-12-03T21:30:00Z' });
    expect(ids(applyFilters([in23, next], { deadlineTo: '2026-12-03' }))).toEqual(['x']);
  });
  it('deadlineFrom date-only starts at Moscow midnight', () => {
    const before = makeTender({ id: 'x', deadlineAt: '2026-12-02T20:59:00Z' });
    const on = makeTender({ id: 'y', deadlineAt: '2026-12-02T21:00:00Z' });
    expect(ids(applyFilters([before, on], { deadlineFrom: '2026-12-03' }))).toEqual(['y']);
  });
  it('nmcMin excludes absent', () =>
    expect(ids(applyFilters(all, { nmcMin: 1000000 }))).toEqual(['b']));
  it('nmcMax excludes absent', () =>
    expect(ids(applyFilters(all, { nmcMax: 1000000 }))).toEqual(['a']));
  it('vendor', () => expect(ids(applyFilters(all, { vendor: ['drweb'] }))).toEqual(['b']));
  it('score keeps the listed scores', () => {
    const scored = [
      makeTender({ id: 's5', score: 5 }),
      makeTender({ id: 's2', score: 2 }),
      makeTender({ id: 's0', score: 0 }),
      makeTender({ id: 'sn', score: null }),
    ];
    expect(ids(applyFilters(scored, { score: [5, 0] }))).toEqual(['s5', 's0']);
  });
  it('score 0 is a real score, not "none"', () => {
    const scored = [makeTender({ id: 's0', score: 0 }), makeTender({ id: 'sn', score: null })];
    expect(ids(applyFilters(scored, { score: [0] }))).toEqual(['s0']);
    expect(ids(applyFilters(scored, { score: ['none'] }))).toEqual(['sn']);
  });
  it('score "none" combines with numbers', () => {
    const scored = [makeTender({ id: 's3', score: 3 }), makeTender({ id: 'sn', score: null }), makeTender({ id: 's1', score: 1 })];
    expect(ids(applyFilters(scored, { score: [3, 'none'] }))).toEqual(['s3', 'sn']);
  });
  it('empty score list keeps all', () => {
    expect(ids(applyFilters(all, { score: [] }))).toEqual(['a', 'b', 'c']);
  });
  it('empty result', () => expect(applyFilters(all, { text: 'нет такого' })).toEqual([]));
});
