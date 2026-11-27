import type { CatalogItem, ProposalDraft, ProposalRow } from '@/model/tender';
import {
  STANDARD_VAT_RATE,
  isProposalComplete,
  offerRubOf,
  proposalTotals,
  rowSum,
  rowVat,
  systemProposal,
} from './proposal';

const row = (over: Partial<ProposalRow> = {}): ProposalRow => ({
  id: 'r1',
  sku: 'S1',
  name: 'Лицензия',
  qty: 2,
  priceRub: 100,
  vatRate: 22,
  ...over,
});

const complete = (over: Partial<ProposalDraft> = {}): ProposalDraft => ({
  rows: [row()],
  payment: 'prepay',
  deliveryDate: '2026-12-20',
  validUntil: '2026-12-31',
  ...over,
});

describe('VAT', () => {
  it('uses 22 % as the standard rate', () => expect(STANDARD_VAT_RATE).toBe(22));

  it('rowSum is qty times price, rounded to kopecks', () => {
    expect(rowSum(row({ qty: 50, priceRub: 3290 }))).toBe(164500);
    expect(rowSum(row({ qty: 3, priceRub: 0.1 }))).toBe(0.3);
  });

  it('rowVat extracts VAT from a VAT-inclusive sum: sum * rate / (100 + rate)', () => {
    expect(rowVat(row({ qty: 1, priceRub: 122, vatRate: 22 }))).toBe(22);
    // 164500 * 22 / 122 = 29663.934...
    expect(rowVat(row({ qty: 50, priceRub: 3290, vatRate: 22 }))).toBe(29663.93);
  });

  it('every price includes 22 % VAT: sum / 1.22 * 0.22, whatever the stored vatRate says', () => {
    expect(rowVat(row({ vatRate: 0, qty: 50, priceRub: 3290 }))).toBe(29663.93);
    expect(rowVat(row({ qty: 660, priceRub: 1150 }))).toBe(136868.85); // sum 759 000,00
  });

  it('rounds VAT per row, so the total VAT is the sum of rounded row VATs', () => {
    const rows = [row({ id: 'a', qty: 1, priceRub: 100.01 }), row({ id: 'b', qty: 1, priceRub: 100.01 })];
    // each: 100.01 * 22 / 122 = 18.0346... -> 18.03
    expect(rowVat(rows[0])).toBe(18.03);
    expect(proposalTotals(rows)).toEqual({ totalRub: 200.02, vatRub: 36.06 });
  });

  it('totals sum the sums and the row VATs', () => {
    const rows = [row({ qty: 1, priceRub: 122 }), row({ id: 'r2', qty: 2, priceRub: 61 })];
    expect(proposalTotals(rows)).toEqual({ totalRub: 244, vatRub: 44 });
  });

  it('totals of no rows are zero', () => expect(proposalTotals([])).toEqual({ totalRub: 0, vatRub: 0 }));
});

describe('systemProposal', () => {
  const catalog: CatalogItem[] = [
    { sku: 'KL', name: 'Kaspersky', priceRub: 3290, vatRate: 0 }, // legacy catalogue value, ignored
    { sku: 'HW', name: 'Токен', priceRub: 1900, vatRate: 22 },
  ];
  const tender = {
    id: 't1',
    payment: { kind: 'postpay' as const, days: 10 },
    items: [
      { name: 'Касперский 50 шт', qty: 50, unit: 'шт.', catalogMatch: { sku: 'KL', name: 'Kaspersky', priceRub: 3290 } },
      { name: 'Что-то непонятное', qty: 1, unit: 'шт.' },
      { name: 'Токен', qty: 3, unit: 'шт.', catalogMatch: { sku: 'HW', name: 'Токен', priceRub: 1900 } },
      { name: 'Неизвестный артикул', qty: 1, unit: 'шт.', catalogMatch: { sku: 'ZZ', name: 'ZZ', priceRub: 10 } },
    ],
  };

  it('builds rows from items matched to the catalogue and skips unmatched items', () => {
    const d = systemProposal(tender);
    expect(d.rows.map((r) => r.sku)).toEqual(['KL', 'HW', 'ZZ']);
    expect(d.rows[0]).toEqual({ id: 't1-0', sku: 'KL', name: 'Kaspersky', qty: 50, priceRub: 3290, vatRate: 22 });
  });

  it('uses the 22 % rate in every row, whatever the catalogue item says', () => {
    const d = systemProposal(tender);
    expect(d.rows.map((r) => r.vatRate)).toEqual([22, 22, STANDARD_VAT_RATE]);
  });

  it('maps payment and leaves the dates empty', () => {
    expect(systemProposal(tender)).toMatchObject({ payment: 'postpay', deliveryDate: null, validUntil: null });
    expect(systemProposal({ ...tender, payment: { kind: 'mixed', days: null } }).payment).toBeNull();
    expect(systemProposal({ ...tender, payment: { kind: 'prepay', days: null } }).payment).toBe('prepay');
  });

  it('gives an empty row list when nothing matched', () => {
    expect(systemProposal({ ...tender, items: [] }).rows).toEqual([]);
  });
});

describe('isProposalComplete', () => {
  it('accepts a full draft', () => expect(isProposalComplete(complete())).toBe(true));
  it('needs at least one row', () => expect(isProposalComplete(complete({ rows: [] }))).toBe(false));
  it('needs payment, delivery date and validity date', () => {
    expect(isProposalComplete(complete({ payment: null }))).toBe(false);
    expect(isProposalComplete(complete({ deliveryDate: null }))).toBe(false);
    expect(isProposalComplete(complete({ validUntil: '' }))).toBe(false);
  });
  it('needs a name, a positive quantity and a positive price in every row', () => {
    expect(isProposalComplete(complete({ rows: [row({ name: '  ' })] }))).toBe(false);
    expect(isProposalComplete(complete({ rows: [row({ qty: 0 })] }))).toBe(false);
    expect(isProposalComplete(complete({ rows: [row({ priceRub: 0 })] }))).toBe(false);
    expect(isProposalComplete(complete({ rows: [row(), row({ id: 'r2', qty: Number.NaN })] }))).toBe(false);
  });
});

describe('offerRubOf', () => {
  it('is null while nothing is saved and the saved total otherwise', () => {
    expect(offerRubOf({ system: complete(), saved: null })).toBeNull();
    expect(offerRubOf({ system: complete(), saved: { ...complete(), savedAt: '2026-12-01T10:00:00+03:00' } })).toBe(200);
  });
});

describe('no upper limit on a sum', () => {
  const big = row({ qty: 999, priceRub: 9_999_999.99 });
  it('999 x 9 999 999,99 is calculated to the kopeck, with no float drift and no clamping', () => {
    expect(rowSum(big)).toBe(9_989_999_990.01);
    expect(rowVat(big)).toBe(1_801_475_408.03); // 998 999 999 001 kop x 22 / 122, rounded to kopecks
    expect(proposalTotals([big])).toEqual({ totalRub: 9_989_999_990.01, vatRub: 1_801_475_408.03 });
  });
  it('totals add up in whole kopecks over many large rows', () => {
    const rows = Array.from({ length: 10 }, (_, i) => row({ id: `r${i}`, qty: 999, priceRub: 9_999_999.99 }));
    expect(proposalTotals(rows).totalRub).toBe(99_899_999_900.1);
  });
  it('a price with float-unfriendly kopecks keeps them (0,29 x 3, 1,15 x 100)', () => {
    expect(rowSum(row({ qty: 3, priceRub: 0.29 }))).toBe(0.87);
    expect(rowSum(row({ qty: 100, priceRub: 1.15 }))).toBe(115);
  });
  it('the saved КП total is the list offer, however large', () => {
    const saved = { ...complete({ rows: [big] }), savedAt: '2026-12-01T10:00:00+03:00' };
    expect(offerRubOf({ system: complete(), saved })).toBe(9_989_999_990.01);
  });
});
