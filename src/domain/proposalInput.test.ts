import type { CatalogItem, ProposalRow } from '@/model/tender';
import {
  PRICE_MATCH,
  PRICE_MAX,
  QTY_MATCH,
  QTY_MAX,
  SUM_MAX,
  clampPrice,
  clampQty,
  findCatalogItem,
  formatPriceInput,
  parsePrice,
  parseQty,
  rowWithSku,
} from './proposalInput';

const catalog: CatalogItem[] = [
  { sku: 'KL4863RAPFS', name: 'Kaspersky Standard', priceRub: 3290, vatRate: 22 },
  { sku: 'LBW-BC-12M', name: 'Dr.Web Desktop', priceRub: 1150, vatRate: 22 },
];
const row: ProposalRow = { id: 'r', sku: '', name: '', qty: 5, priceRub: 0, vatRate: 22 };

describe('quantity input', () => {
  it('allows up to three digits while typing', () => {
    expect(QTY_MATCH.test('')).toBe(true);
    expect(QTY_MATCH.test('999')).toBe(true);
    expect(QTY_MATCH.test('1000')).toBe(false);
    expect(QTY_MATCH.test('1.5')).toBe(false);
    expect(QTY_MATCH.test('-1')).toBe(false);
    expect(QTY_MAX).toBe(999);
  });
  it('parses a whole number, nothing for empty text', () => {
    expect(parseQty('120')).toBe(120);
    expect(parseQty('')).toBeNull();
    expect(parseQty('  ')).toBeNull();
  });
});

describe('price input', () => {
  it('allows up to 7 integer digits and 2 decimals, comma or dot', () => {
    for (const ok of ['', '1', '9999999', '9999999,99', '9999999.99', '12,', '0,5']) expect(PRICE_MATCH.test(ok)).toBe(true);
    for (const bad of ['10000000', '1,234', 'abc', '1,2,3', '-5']) expect(PRICE_MATCH.test(bad)).toBe(false);
    expect(PRICE_MAX).toBe(9999999.99);
  });
  it('parses to rubles with kopecks', () => {
    expect(parsePrice('1150')).toBe(1150);
    expect(parsePrice('1150,5')).toBe(1150.5);
    expect(parsePrice('9999999,99')).toBe(PRICE_MAX);
    expect(parsePrice('')).toBeNull();
    expect(parsePrice(',')).toBeNull();
  });
  it('shows the stored price for editing: no thousands separators, comma decimals', () => {
    expect(formatPriceInput(1150)).toBe('1150');
    expect(formatPriceInput(1150.5)).toBe('1150,5');
    expect(formatPriceInput(0)).toBe('0');
  });
});

describe('article autofill', () => {
  it('finds a catalogue item by the exact article (trimmed, case-insensitive)', () => {
    expect(findCatalogItem(' kl4863rapfs ', catalog)?.sku).toBe('KL4863RAPFS');
    expect(findCatalogItem('KL4863', catalog)).toBeUndefined();
    expect(findCatalogItem('', catalog)).toBeUndefined();
  });
  it('fills the name and the price from a matching article and keeps the quantity', () => {
    expect(rowWithSku(row, 'lbw-bc-12m', catalog)).toEqual({ ...row, sku: 'LBW-BC-12M', name: 'Dr.Web Desktop', priceRub: 1150 });
  });
  it('keeps the typed article and the price of an unknown one; the name is cleared (it is not editable)', () => {
    const matched = rowWithSku({ ...row, priceRub: 2000 }, 'KL4863RAPFS', catalog);
    expect(rowWithSku(matched, 'ZZ-1', catalog)).toEqual({ ...matched, sku: 'ZZ-1', name: '' });
  });
});

describe('row sum limit', () => {
  it('a row sum is at most 99 999 999,99', () => expect(SUM_MAX).toBe(99999999.99));
  it('leaves a quantity and a price whose sum fits', () => {
    expect(clampQty(999, 1000)).toBe(999);
    expect(clampPrice(9999999.99, 10)).toBe(9999999.99);
  });
  it('lowers the quantity just being typed to the largest one that keeps the sum within the limit', () => {
    expect(clampQty(999, 9999999.99)).toBe(10); // 10 x 9 999 999,99 = 99 999 999,90
    expect(clampQty(5, 0)).toBe(5); // no price yet
  });
  it('lowers the price just being typed to the largest one that keeps the sum within the limit', () => {
    expect(clampPrice(9999999.99, 999)).toBe(100100.1); // 999 x 100 100,10 = 99 999 999,90
    expect(clampPrice(50, 0)).toBe(50); // no quantity yet
  });
});
