import { DEFAULT_NOW } from '../clock';
import { enrichMock, type RawTender } from './enrich';
import { TenderSchema } from '@/model/tender';

function raw(over: Partial<RawTender> = {}): RawTender {
  return {
    id: 'r1',
    listings: [{ source: 'tektorg', number: '1', url: 'https://example.test/1' }],
    title: 'Лицензии антивируса',
    customer: { name: 'ООО Заказчик' },
    nmc: { amountRub: 500000, vat: 'incl' },
    publishedAt: '2026-12-01T10:00:00+03:00',
    deadlineAt: '2026-12-03T13:00:00+03:00',
    deadlineTzVerified: true,
    mayExtend: false,
    status: 'new',
    vendors: ['kaspersky'],
    payment: { kind: 'postpay', days: 14, basis: 'по акту' },
    paymentTerms: 'Оплата в течение 14 дней',
    contractFormat: 'by_invoice',
    hasTechSpec: false,
    smbOnly: false,
    simplifiedSubmission: true,
    softwareSubject: true,
    lotNumber: null,
    offerValidityDays: 30,
    requiredDeliveryDays: 5,
    deliveryDaysConfirmed: 2,
    quotePrep: 'not_started',
    mock: true,
    ...over,
  };
}

const enrich = (r: RawTender, now: Date = DEFAULT_NOW) => enrichMock(r, now);

const verdicts = (t: ReturnType<typeof enrichMock>) =>
  Object.fromEntries(t.scoreConditions.map((c) => [c.code, c.verdict]));

describe('enrichMock', () => {
  it('admits a tender with four confirmed conditions and scores 4 of 5', () => {
    const t = enrich(raw());
    expect(TenderSchema.safeParse(t).success).toBe(true);
    expect(t.admission.state).toBe('admitted');
    expect(t.admission.conditions).toHaveLength(4);
    expect(t.scoreConditions).toHaveLength(5);
    expect(verdicts(t)).toEqual({
      prepayment: 'no',
      by_invoice: 'yes',
      no_attached_spec: 'yes',
      time_to_submit: 'yes',
      time_to_deliver: 'yes',
    });
    expect(t.score).toBe(4);
    expect(t.recommendation).toBe('submit');
    expect(t.scoreExplanation).toBe(
      '4/5. Постоплата 14 дней. Подача завтра в 13:00 МСК, на подготовку хватает времени. ' +
        'По счёту, без вложенного ТЗ, срок поставки подтверждён.',
    );
  });

  it('excludes when НМЦ is over the limit and leaves the score empty', () => {
    const t = enrich(raw({ nmc: { amountRub: 1_250_000 } }));
    expect(t.admission.state).toBe('excluded');
    expect(t.admission.reason).toMatch(/НМЦ/);
    expect(t.score).toBeNull();
    expect(t.recommendation).toBe('skip');
  });

  it('keeps exactly 1 000 000 inside the limit', () => {
    expect(enrich(raw({ nmc: { amountRub: 1_000_000 } })).admission.state).toBe('admitted');
  });

  it('puts a missing НМЦ on review and normalises marketplace zero', () => {
    const t = enrich(raw({ nmc: { amountRub: 0 } }));
    expect(t.nmc).toEqual({ amountRub: null, state: 'absent', vat: 'unknown' });
    expect(t.admission.state).toBe('review');
    expect(t.score).toBeNull();
    expect(t.recommendation).toBe('check');
  });

  it('excludes SMB-only, non-simplified and closed procedures', () => {
    expect(enrich(raw({ smbOnly: true })).admission.state).toBe('excluded');
    expect(enrich(raw({ simplifiedSubmission: false })).admission.state).toBe('excluded');
    const closed = enrich(raw({ closed: true }));
    expect(closed.admission.state).toBe('excluded');
    expect(closed.recommendation).toBe('skip');
  });

  it('excludes a tender whose deadline has passed unless it was already submitted, won or lost', () => {
    const past = '2026-12-01T12:00:00+03:00';
    const expired = enrich(raw({ deadlineAt: past, status: 'new' }));
    expect(expired.admission.state).toBe('excluded');
    expect(expired.admission.reason).toBe('Срок подачи истёк');
    expect(expired.score).toBeNull();
    expect(expired.recommendation).toBe('skip');
    for (const status of ['submitted', 'won', 'lost'] as const) {
      expect(enrich(raw({ deadlineAt: past, status })).admission.state).not.toBe('excluded');
    }
  });

  it('sends unknown conditions to review', () => {
    expect(enrich(raw({ softwareSubject: null })).admission.state).toBe('review');
    expect(enrich(raw({ smbOnly: null })).admission.state).toBe('review');
  });

  it('marks time_to_submit no when the deadline is past or tight, unknown without timezone', () => {
    expect(verdicts(enrich(raw({ deadlineAt: '2026-12-01T12:00:00+03:00' }))).time_to_submit).toBe('no');
    expect(
      verdicts(enrich(raw({ deadlineAt: new Date(DEFAULT_NOW.getTime() + 3_600_000).toISOString() })))
        .time_to_submit,
    ).toBe('no');
    expect(verdicts(enrich(raw({ deadlineTzVerified: false }))).time_to_submit).toBe('unknown');
  });

  it('derives the remaining verdicts', () => {
    const t = enrich(
      raw({
        payment: { kind: 'prepay', days: 5 },
        contractFormat: 'customer_template',
        hasTechSpec: null,
        requiredDeliveryDays: 3,
        deliveryDaysConfirmed: 7,
      }),
    );
    expect(verdicts(t)).toMatchObject({
      prepayment: 'yes',
      by_invoice: 'no',
      no_attached_spec: 'unknown',
      time_to_deliver: 'no',
    });
    expect(verdicts(enrich(raw({ payment: { kind: 'mixed', days: null } }))).prepayment).toBe('unknown');
    expect(verdicts(enrich(raw({ requiredDeliveryDays: null }))).time_to_deliver).toBe('unknown');
  });

  it('submit needs score 4+, lower admitted scores need a check', () => {
    const low = enrich(raw({ contractFormat: 'unknown', hasTechSpec: true }));
    expect(low.admission.state).toBe('admitted');
    expect(low.score).toBeLessThan(4);
    expect(low.recommendation).toBe('check');
  });

  it('depends on the clock passed in', () => {
    const r = raw();
    const a = enrich(r);
    const later = enrich(r, new Date(DEFAULT_NOW.getTime() + 2 * 86_400_000));
    expect(verdicts(a).time_to_submit).toBe('yes');
    expect(verdicts(later).time_to_submit).toBe('no');
    expect(later.scoreExplanation).not.toBe(a.scoreExplanation);
    expect(later.risks).toContain('Срок подачи истёк');
  });
});
