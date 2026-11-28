import { ProposalRowSchema, TenderSchema, normalizeNmc } from './tender';
import { makeTender } from '@/test/factory';

describe('TenderSchema', () => {
  it('accepts a valid tender', () => {
    expect(TenderSchema.parse(makeTender()).id).toBe('t1');
  });
    it('rejects score 6, accepts null', () => {
    expect(() => TenderSchema.parse(makeTender({ score: 6 as never }))).toThrow();
    expect(TenderSchema.parse(makeTender({ score: null })).score).toBeNull();
  });
  it('rejects inconsistent НМЦ', () => {
    expect(() =>
      TenderSchema.parse(makeTender({ nmc: { amountRub: 0, state: 'known', vat: 'incl' } })),
    ).toThrow();
    expect(() =>
      TenderSchema.parse(makeTender({ nmc: { amountRub: 500, state: 'absent', vat: 'incl' } })),
    ).toThrow();
  });
  it('rejects unverified НМЦ without a positive amount', () => {
    for (const amountRub of [0, -5, null]) {
      expect(() =>
        TenderSchema.parse(makeTender({ nmc: { amountRub, state: 'unverified', vat: 'incl' } })),
      ).toThrow();
    }
    expect(
      TenderSchema.parse(makeTender({ nmc: { amountRub: 10, state: 'unverified', vat: 'incl' } })).nmc.state,
    ).toBe('unverified');
  });
  it('rejects invalid deadlineAt', () =>
    expect(() => TenderSchema.parse(makeTender({ deadlineAt: 'tomorrow' }))).toThrow());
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
  it('forces absent+null for inconsistent absent with amount', () =>
    expect(normalizeNmc({ amountRub: 500, state: 'absent' })).toMatchObject({
      amountRub: null,
      state: 'absent',
    }));
  it('null amount is absent', () => {
    expect(normalizeNmc({ amountRub: null }).state).toBe('absent');
  });
});

describe('ProposalRowSchema manual check fields', () => {
  const row = { id: 'r1', sku: 'A', name: 'Альфа', qty: 1, priceRub: 10, vatRate: 22 as const };
  it('accepts a row without the fields (old backend)', () => {
    expect(ProposalRowSchema.parse(row)).toEqual(row);
  });
  it('keeps manualCheck and manualCheckNote when present', () => {
    const withFlags = { ...row, manualCheck: true, manualCheckNote: 'Гарантия 5 лет' };
    expect(ProposalRowSchema.parse(withFlags)).toEqual(withFlags);
    expect(ProposalRowSchema.parse({ ...row, manualCheck: false, manualCheckNote: null })).toMatchObject({ manualCheck: false, manualCheckNote: null });
  });
});
