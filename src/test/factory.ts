import { normalizeNmc, type Tender, type TenderDetail } from '@/model/tender';

export function makeTender(over: Partial<Tender> = {}): Tender {
  return {
    id: 't1',
    listings: [{ source: 'tektorg', number: '100', url: 'https://example.test/100' }],
    title: 'Лицензии антивируса',
    customer: { name: 'ООО Заказчик' },
    nmc: normalizeNmc({ amountRub: 500000, state: 'known', vat: 'incl' }),
    publishedAt: '2026-11-25T10:00:00Z',
    deadlineAt: '2026-12-10T10:00:00Z',
    deadlineTzVerified: true,
    mayExtend: false,
    status: 'new',
    archived: false,
    decision: null,
    admission: { state: 'admitted', reason: 'ok', conditions: [] },
    score: 4,
    scoreConditions: [],
    scoreExplanation: '',
    payment: { kind: 'unknown', days: null },
    lotNumber: null,
    offerValidityDays: null,
    requiredDeliveryDays: null,
    quotePrep: 'not_started',
    recommendation: 'submit',
    risks: [],
    vendors: ['kaspersky'],
    paymentTerms: null,
    contractFormat: 'unknown',
    hasTechSpec: null,
    smbOnly: null,
    simplifiedSubmission: null,
    commentsCount: 0,
    offerRub: null,
    ...over,
  };
}

export function makeDetail(over: Partial<TenderDetail> = {}): TenderDetail {
  return {
    ...makeTender(),
    items: [],
    files: [],
    comments: [],
    decisionHistory: [],
    proposal: { system: { rows: [], payment: null, deliveryDate: null, validUntil: null }, saved: null },
    ...over,
  };
}
