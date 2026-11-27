import { kpDocumentModel } from './kpDocumentModel';
import type { SavedProposal } from '@/model/tender';

const saved: SavedProposal = {
  rows: [
    { id: 'a', sku: 'KL-1', name: 'Kaspersky', qty: 2, priceRub: 1000, vatRate: 22 },
    { id: 'b', sku: 'RG-1', name: 'Реестровое ПО', qty: 1, priceRub: 500.5, vatRate: 22 },
  ],
  payment: 'postpay',
  deliveryDate: '2026-12-20',
  validUntil: '2026-12-31',
  savedAt: '2026-11-26T21:30:00Z', // 27.11 in Moscow
};
const customer = { customer: { name: 'ООО Заказчик' } };

describe('kpDocumentModel', () => {
  const m = kpDocumentModel(customer, saved);

  it('addresses the customer and dates the document by the saved date (Moscow, DD.MM.YYYY)', () => {
    expect(m.whereTo).toBe('Куда: ООО Заказчик');
    expect(m.outgoing).toBe('Исх. № бн от 27.11.2026.');
  });

  it('builds rows, VAT and totals', () => {
    expect(m.columns).toHaveLength(6);
    expect(m.rows[0]).toEqual({
      sku: 'KL-1', name: 'Kaspersky', qty: '2', price: '1 000,00', sum: '2 000,00', vat: '360,66',
    });
    expect(m.rows[1].vat).toBe('90,25'); // 500,50 / 1.22 * 0.22
    expect(m.totals).toEqual({ label: 'Итого', sum: '2 500,50', vat: '450,91' });
  });

  it('writes the three terms lines and the signature', () => {
    expect(m.terms).toEqual([
      'Условия оплаты: Постоплата.',
      'Срок поставки: 20.12.2026.',
      'Срок действия коммерческого предложения - до 31.12.2026.',
    ]);
    expect(m.priceNote).toMatch(/^Цена указана с учетом всех налогов/);
    expect(m.signature).toEqual({ name: 'Бондаренко Александр', position: 'Директор департамента' });
  });

  it('never prints «Без НДС»: every row carries 22 % VAT, whatever the stored vatRate', () => {
    const legacy = kpDocumentModel(customer, { ...saved, rows: [{ ...saved.rows[1], vatRate: 0 }] });
    expect(legacy.rows[0].vat).toBe('90,25');
    expect(legacy.totals.vat).toBe('90,25');
  });
});
