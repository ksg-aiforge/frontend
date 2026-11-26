import { mskDateKey } from '@/domain/format';
import { proposalTotals, rowSum, rowVat } from '@/domain/proposal';
import { ru } from '@/i18n/ru';
import type { SavedProposal, TenderDetail } from '@/model/tender';
import { formatAmount, formatDate, formatVat } from '../format';

export const KP_SENDER = {
  name: 'ПАО «Софтлайн»',
  addressLines: [
    '119021, город Москва, ул Льва Толстого, д. 5 стр. 1, этаж 3, помещ. 1, ком. №2, 2а (а-311)',
    'Т +7 495 232 00 23 | info@softline.com',
    'www.softline.ru | www.softline.com',
  ],
};

export const KP_SIGNATURE = { name: 'Бондаренко Александр', position: 'Директор департамента' };

export interface KpRow {
  sku: string;
  name: string;
  qty: string;
  price: string;
  sum: string;
  vat: string;
}

/** Everything the КП shows, as ready strings: built once, rendered by both pdf.ts and docx.ts. */
export interface KpDocumentModel {
  sender: typeof KP_SENDER;
  /** «Куда: …» */
  whereTo: string;
  /** «Исх. № бн от DD.MM.YYYY.» */
  outgoing: string;
  greeting: string;
  intro: string;
  columns: string[];
  rows: KpRow[];
  totals: { label: string; sum: string; vat: string };
  priceNote: string;
  /** Условия оплаты, Срок поставки, Срок действия: three lines. */
  terms: string[];
  signature: typeof KP_SIGNATURE;
}

export function kpDocumentModel(tender: Pick<TenderDetail, 'customer'>, saved: SavedProposal): KpDocumentModel {
  const c = ru.proposal.columns;
  const totals = proposalTotals(saved.rows);
  const allExempt = saved.rows.length > 0 && saved.rows.every((r) => r.vatRate === 0);
  const payment = saved.payment ? ru.proposal.paymentOptions[saved.payment] : '';
  return {
    sender: KP_SENDER,
    whereTo: `Куда: ${tender.customer.name}`,
    outgoing: `Исх. № бн от ${formatDate(mskDateKey(saved.savedAt))}.`,
    greeting: 'Уважаемый заказчик!',
    intro: `${KP_SENDER.name} предлагает Вашему вниманию коммерческое предложение на следующих условиях:`,
    columns: [c.sku, c.name, c.qty, c.price, c.sum, c.vat],
    rows: saved.rows.map((r) => ({
      sku: r.sku,
      name: r.name,
      qty: String(r.qty),
      price: formatAmount(r.priceRub),
      sum: formatAmount(rowSum(r)),
      vat: formatVat(r.vatRate, rowVat(r)),
    })),
    totals: {
      label: ru.proposal.total,
      sum: formatAmount(totals.totalRub),
      vat: allExempt ? ru.proposal.noVat : formatAmount(totals.vatRub),
    },
    priceNote: 'Цена указана с учетом всех налогов, сборов, и других обязательных платежей.',
    terms: [
      `Условия оплаты: ${payment}.`,
      `Срок поставки: ${saved.deliveryDate ? formatDate(saved.deliveryDate) : ''}.`,
      `Срок действия коммерческого предложения - до ${saved.validUntil ? formatDate(saved.validUntil) : ''}.`,
    ],
    signature: KP_SIGNATURE,
  };
}
