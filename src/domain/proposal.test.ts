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

  it('rowVat is zero for a registry-software row without VAT', () => {
    expect(rowVat(row({ vatRate: 0, qty: 50, priceRub: 3290 }))).toBe(0);
  });

  it('rounds VAT per row, so the total VAT is the sum of rounded row VATs', () => {
    const rows = [row({ id: 'a', qty: 1, priceRub: 100.01 }), row({ id: 'b', qty: 1, priceRub: 100.01 })];
    // each: 100.01 * 22 / 122 = 18.0346... -> 18.03
    expect(rowVat(rows[0])).toBe(18.03);
    expect(proposalTotals(rows)).toEqual({ totalRub: 200.02, vatRub: 36.06 });
  });

  it('totals mix rows with and without VAT', () => {
    const rows = [row({ qty: 1, priceRub: 122, vatRate: 22 }), row({ id: 'r2', qty: 2, priceRub: 50, vatRate: 0 })];
    expect(proposalTotals(rows)).toEqual({ totalRub: 222, vatRub: 22 });
  });

  it('totals of no rows are zero', () => expect(proposalTotals([])).toEqual({ totalRub: 0, vatRub: 0 }));
});

describe('systemProposal', () => {
  const catalog: CatalogItem[] = [
    { sku: 'KL', name: 'Kaspersky', priceRub: 3290, vatRate: 0 },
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
    const d = systemProposal(tender, catalog);
    expect(d.rows.map((r) => r.sku)).toEqual(['KL', 'HW', 'ZZ']);
    expect(d.rows[0]).toEqual({ id: 't1-0', sku: 'KL', name: 'Kaspersky', qty: 50, priceRub: 3290, vatRate: 0 });
  });

  it('takes the rate from the catalogue item and falls back to the standard one', () => {
    const d = systemProposal(tender, catalog);
    expect(d.rows.map((r) => r.vatRate)).toEqual([0, 22, STANDARD_VAT_RATE]);
  });

  it('maps payment and leaves the dates empty', () => {
    expect(systemProposal(tender, catalog)).toMatchObject({ payment: 'postpay', deliveryDate: null, validUntil: null });
    expect(systemProposal({ ...tender, payment: { kind: 'mixed', days: null } }, catalog).payment).toBeNull();
    expect(systemProposal({ ...tender, payment: { kind: 'prepay', days: null } }, catalog).payment).toBe('prepay');
  });

  it('gives an empty row list when nothing matched', () => {
    expect(systemProposal({ ...tender, items: [] }, catalog).rows).toEqual([]);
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
