import { normalizeNmc } from '@/model/tender';
import { makeTender } from '@/test/factory';
import { toCsv } from './csv';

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

  it('includes score, admission state and reason', () => {
    const csv = toCsv([
      makeTender({ score: 3, admission: { state: 'excluded', reason: 'Не ПО, а железо', conditions: [] } }),
    ]);
    expect(csv).toContain(',3,');
    expect(csv).toContain('Исключена');
    expect(csv).toContain('"Не ПО, а железо"');
  });
});
