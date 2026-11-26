import { TenderSchema, normalizeNmc } from './tender';
import { makeTender } from '@/test/factory';

describe('TenderSchema', () => {
  it('accepts a valid tender', () => {
    expect(TenderSchema.parse(makeTender()).id).toBe('t1');
  });
  it('rejects score 101', () => {
    expect(() => TenderSchema.parse(makeTender({ score: 101 }))).toThrow();
  });
  it('rejects empty listings', () => {
    expect(() => TenderSchema.parse(makeTender({ listings: [] }))).toThrow();
  });
});

describe('normalizeNmc', () => {
  it('turns 0 into absent', () => {
    const n = normalizeNmc({ amountRub: 0, state: 'known' });
    expect(n.state).toBe('absent');
    expect(n.amountRub).toBeNull();
  });
  it('keeps a known amount', () => {
    expect(normalizeNmc({ amountRub: 10, state: 'known', vat: 'incl' })).toEqual({
      amountRub: 10,
      state: 'known',
      vat: 'incl',
    });
  });
  it('null amount is absent', () => {
    expect(normalizeNmc({ amountRub: null }).state).toBe('absent');
  });
});
