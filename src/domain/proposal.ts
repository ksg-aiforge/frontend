import type {
  Item,
  Proposal,
  ProposalDraft,
  ProposalRow,
  Tender,
  VatRate,
} from '@/model/tender';

/** VAT rate in percent (22 % from 2026-01-01). Every price in the КП includes it; the per-row `vatRate` field is not used. */
export const STANDARD_VAT_RATE: VatRate = 22;

const kopecks = (rub: number) => Math.round(rub * 100);

/** Row sum in whole kopecks: the price in kopecks times the quantity is an exact integer, so there is no limit and no float drift. */
function sumKop(r: ProposalRow): number {
  return Math.round(kopecks(r.priceRub) * r.qty);
}

function vatKop(r: ProposalRow): number {
  // The price already contains VAT, so VAT = sum / 1.22 * 0.22 = sum * 22 / 122; rounded per row.
  return Math.round((sumKop(r) * STANDARD_VAT_RATE) / (100 + STANDARD_VAT_RATE));
}

/** Row total in rubles, VAT included. */
export const rowSum = (r: ProposalRow): number => sumKop(r) / 100;

/** VAT contained in the row total, rounded to kopecks. */
export const rowVat = (r: ProposalRow): number => vatKop(r) / 100;

export function proposalTotals(rows: ProposalRow[]): { totalRub: number; vatRub: number } {
  const total = rows.reduce((a, r) => a + sumKop(r), 0);
  const vat = rows.reduce((a, r) => a + vatKop(r), 0);
  return { totalRub: total / 100, vatRub: vat / 100 };
}

type SystemSource = { id: string; items: Item[]; payment: Pick<Tender['payment'], 'kind'> & Partial<Tender['payment']> };

/** The КП the system proposes: tender items matched to the catalogue, at the standard 22 % VAT. */
export function systemProposal(tender: SystemSource): ProposalDraft {
  const rows: ProposalRow[] = [];
  tender.items.forEach((item, index) => {
    const m = item.catalogMatch;
    if (!m) return;
    rows.push({
      id: `${tender.id}-${index}`,
      sku: m.sku,
      name: m.name,
      qty: item.qty,
      priceRub: m.priceRub,
      vatRate: STANDARD_VAT_RATE,
    });
  });
  const kind = tender.payment.kind;
  return {
    rows,
    payment: kind === 'prepay' || kind === 'postpay' ? kind : null,
    deliveryDate: null,
    validUntil: null,
  };
}

const filled = (s: string | null) => s !== null && s.trim() !== '';

/** Enables the «Сохранить» button: every row is usable and the terms are set. */
export function isProposalComplete(d: ProposalDraft): boolean {
  return (
    d.rows.length > 0 &&
    d.rows.every((r) => r.name.trim() !== '' && r.qty > 0 && r.priceRub > 0) &&
    d.payment !== null &&
    filled(d.deliveryDate) &&
    filled(d.validUntil)
  );
}

/** List column «Предложение»: total of the saved КП; null while nothing is saved. */
export function offerRubOf(p: Proposal): number | null {
  return p.saved ? proposalTotals(p.saved.rows).totalRub : null;
}
