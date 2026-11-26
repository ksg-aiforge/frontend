import { normalizeNmc } from '@/model/tender';
import { makeTender } from '@/test/factory';
import { api, DEFAULT_NOW } from '@/api';
import { cell, fetchAllCsv, toCsv } from './csv';

describe('toCsv', () => {
  it('writes a header and escapes quotes, commas and newlines', () => {
    const csv = toCsv([makeTender({ title: 'Лицензии "Касперский", 10 шт\nпродление' })]);
    const [header, ...rest] = csv.split('\r\n');
    expect(header).toContain('Балл');
    expect(csv).toContain('"Лицензии ""Касперский"", 10 шт\nпродление"');
    expect(rest.length).toBe(1);
  });

  it('writes "нет НМЦ" for absent НМЦ, never 0', () => {
    const csv = toCsv([makeTender({ nmc: normalizeNmc({ amountRub: 0 }) })]);
    expect(csv).toContain('нет НМЦ');
    expect(csv).not.toMatch(/(^|,)0(,|\r|$)/m);
  });

  it('neutralises spreadsheet formulas in text cells', () => {
    const csv = toCsv([
      makeTender({ title: '=HYPERLINK("http://x","y")', customer: { name: '@SUM(A1)' } }),
    ]);
    expect(csv).toContain(`"'=HYPERLINK(""http://x"",""y"")"`);
    expect(csv).toContain(",'@SUM(A1),");
    expect(toCsv([makeTender({ title: '+1' }), makeTender({ title: '-1' })])).toContain("'+1");
    expect(toCsv([makeTender({ title: '\tx' })])).toContain("'\tx");
  });

  it('leaves numbers, including negative ones, untouched', () => {
    expect(cell(-5)).toBe('-5');
    expect(cell(3)).toBe('3');
  });

  it('writes "нет НМЦ" for an inconsistent zero amount, never "0 ₽"', () => {
    const csv = toCsv([makeTender({ nmc: { amountRub: 0, state: 'unverified', vat: 'unknown' } })]);
    expect(csv).toContain('нет НМЦ');
    expect(csv).not.toContain('0 ₽');
  });

  it('includes score, admission state and reason', () => {
    const csv = toCsv([
      makeTender({ score: 3, admission: { state: 'excluded', reason: 'Не ПО, а железо', conditions: [] } }),
    ]);
    expect(csv).toContain(',3,');
    expect(csv).toContain('Исключена');
    expect(csv).toContain('"Не ПО, а железо"');
  });
});

describe('fetchAllCsv', () => {
  it('exports every matching row, not just one page', async () => {
    const q = { filters: {}, sort: null, page: 1, pageSize: 5, now: DEFAULT_NOW };
    const page = await api.listTenders(q);
    expect(page.total).toBeGreaterThan(5);
    const csv = await fetchAllCsv(q);
    expect(csv.split('\r\n')).toHaveLength(page.total + 1);
  });
});
