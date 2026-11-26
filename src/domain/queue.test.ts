import { compareQueue, sortTenders } from './queue';
import { makeTender } from '@/test/factory';
import type { Tender } from '@/model/tender';

const now = new Date('2026-12-02T06:00:00Z');
const inH = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();
const submit = (verdict: 'yes' | 'no' | 'unknown'): Tender['scoreConditions'] => [
  { code: 'time_to_submit', verdict },
];
const t = (id: string, over: Partial<Tender> = {}) =>
  makeTender({ id, score: 4, deadlineAt: inH(200), ...over });
const order = (ts: Tender[]) => sortTenders(ts, null, now).map((x) => x.id);

describe('compareQueue', () => {
  it('score 5 before 4', () =>
    expect(order([t('a', { score: 4 }), t('b', { score: 5 })])).toEqual(['b', 'a']));
  it('null score last', () =>
    expect(order([t('a', { score: null }), t('b', { score: 0 })])).toEqual(['b', 'a']));
  it('urgent yes, then yes, then unknown', () => {
    const urgent = t('urgent', { deadlineAt: inH(12), scoreConditions: submit('yes') });
    const yes = t('yes', { deadlineAt: inH(72), scoreConditions: submit('yes') });
    const unk = t('unk', { deadlineAt: inH(6), scoreConditions: submit('unknown') });
    expect(order([unk, yes, urgent])).toEqual(['urgent', 'yes', 'unk']);
  });
  it('payment risk order', () => {
    const pre = t('pre', { payment: { kind: 'prepay', days: null } });
    const p5 = t('p5', { payment: { kind: 'postpay', days: 5 } });
    const p14 = t('p14', { payment: { kind: 'postpay', days: 14 } });
    const mix = t('mix', { payment: { kind: 'mixed', days: null } });
    expect(order([mix, p14, p5, pre])).toEqual(['pre', 'p5', 'p14', 'mix']);
  });
  it('all-key-vendor before mixed vendors', () => {
    const key = t('key', { vendors: ['kaspersky', 'drweb'] });
    const mixed = t('mixed', { vendors: ['kaspersky', 'other'] });
    expect(order([mixed, key])).toEqual(['key', 'mixed']);
  });
  it('bigger НМЦ first', () => {
    const big = t('big', { nmc: { amountRub: 900, state: 'known', vat: 'incl' } });
    const small = t('small', { nmc: { amountRub: 100, state: 'known', vat: 'incl' } });
    expect(order([small, big])).toEqual(['big', 'small']);
  });
  it('earlier deadline first', () =>
    expect(order([t('late', { deadlineAt: inH(300) }), t('early', { deadlineAt: inH(250) })])).toEqual(
      ['early', 'late'],
    ));
  it('final tie-break by source, number, lot', () => {
    const l = (source: 'sber' | 'tektorg', number: string) => [{ source, number, url: 'u' }];
    const a = t('a', { listings: l('sber', '2'), lotNumber: '2' });
    const b = t('b', { listings: l('sber', '2'), lotNumber: '1' });
    const c = t('c', { listings: l('sber', '1') });
    const d = t('d', { listings: l('tektorg', '0') });
    expect(order([d, a, b, c])).toEqual(['c', 'b', 'a', 'd']);
  });
  it('compareQueue is 0 for identical tenders', () =>
    expect(compareQueue(t('a'), t('a'), now)).toBe(0));
});

describe('column sort', () => {
  it('nmc desc, absent last', () => {
    const a = t('a', { nmc: { amountRub: 5, state: 'known', vat: 'incl' } });
    const b = t('b', { nmc: { amountRub: 9, state: 'known', vat: 'incl' } });
    const c = t('c', { nmc: { amountRub: null, state: 'absent', vat: 'unknown' } });
    expect(sortTenders([c, a, b], { key: 'nmc', dir: 'desc' }, now).map((x) => x.id)).toEqual([
      'b',
      'a',
      'c',
    ]);
  });
});
