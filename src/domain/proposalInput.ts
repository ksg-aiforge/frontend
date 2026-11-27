import type { CatalogItem, ProposalRow } from '@/model/tender';

/** Quantity: up to three digits. */
export const QTY_MAX = 999;
export const QTY_MATCH = /^\d{0,3}$/;

/** Unit price: up to 9 999 999,99 (seven integer digits, two decimals; comma or dot). */
export const PRICE_MAX = 9_999_999.99;
export const PRICE_MATCH = /^\d{0,7}([.,]\d{0,2})?$/;

/** A row sum (qty x price) is at most 99 999 999,99: the width of the «Сумма» column. */
export const SUM_MAX = 99_999_999.99;

/** The quantity, lowered to the largest one that keeps `qty x price` within SUM_MAX. */
export const clampQty = (qty: number, price: number): number =>
  price > 0 ? Math.min(qty, Math.floor(Math.round(SUM_MAX * 100) / Math.round(price * 100))) : qty;

/** The price, lowered to the largest one (in kopecks) that keeps `qty x price` within SUM_MAX. */
export const clampPrice = (price: number, qty: number): number =>
  qty > 0 ? Math.min(price, Math.floor(Math.round(SUM_MAX * 100) / qty) / 100) : price;

export const parseQty = (text: string): number | null => {
  const t = text.trim();
  return t !== '' && QTY_MATCH.test(t) ? Number(t) : null;
};

export const parsePrice = (text: string): number | null => {
  const t = text.trim();
  if (t === '' || !PRICE_MATCH.test(t) || !/\d/.test(t)) return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) && n <= PRICE_MAX ? n : null;
};

/** The price as the editor shows it: no thousands separators, comma decimals. */
export const formatPriceInput = (price: number): string => String(price).replace('.', ',');

/** The catalogue item whose article equals the typed one (trimmed, case-insensitive). */
export function findCatalogItem(sku: string, catalog: CatalogItem[]): CatalogItem | undefined {
  const key = sku.trim().toLowerCase();
  return key === '' ? undefined : catalog.find((c) => c.sku.toLowerCase() === key);
}

/**
 * The row after the article was typed. A known article fills the name and the price (the price stays editable).
 * An unknown one keeps what was typed and the price; the name is cleared until a match, because it is not editable.
 */
export function rowWithSku(row: ProposalRow, typed: string, catalog: CatalogItem[]): ProposalRow {
  const item = findCatalogItem(typed, catalog);
  return item
    ? { ...row, sku: item.sku, name: item.name, priceRub: item.priceRub }
    : { ...row, sku: typed.trim(), name: '' };
}
