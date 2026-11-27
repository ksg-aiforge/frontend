import { TenderDetailSchema, TenderSchema } from '@/model/tender';
import { urgencyOf } from '@/domain/urgency';
import { DEFAULT_NOW } from '@/api/clock';
import { enrichDetail, type RawTender } from '@/api/mock/enrich';
import { FIXTURES, parseFixtureFile } from './load';

const rows: RawTender[] = FIXTURES.items;
const details = rows.map((r) => enrichDetail(r, DEFAULT_NOW));
const ACTIVE = ['processing', 'new', 'quote_ready'];
const isBurning = (t: (typeof details)[number], now: Date) =>
  ACTIVE.includes(t.status) && urgencyOf(t.deadlineAt, now).level === 'burning';
const count = (p: (t: (typeof details)[number]) => boolean) => details.filter(p).length;
const FIXTURE_SOURCES = ['tektorg', 'click', 'bidzaar', 'rts', 'mosreg', 'sber', 'roseltorg', 'fabrikant'];

describe('fixtures', () => {
  it('every record passes the schemas and ids are unique', () => {
    for (const d of details) {
      expect(TenderSchema.safeParse(d).success).toBe(true);
      expect(TenderDetailSchema.safeParse(d).success).toBe(true);
    }
    expect(new Set(details.map((d) => d.id)).size).toBe(details.length);
    expect(details.length).toBeGreaterThanOrEqual(28);
  });

  it('covers urgency and НМЦ edge cases', () => {
    expect(count((t) => isBurning(t, DEFAULT_NOW))).toBeGreaterThanOrEqual(3);
    expect(count((t) => urgencyOf(t.deadlineAt, DEFAULT_NOW).level === 'expired')).toBeGreaterThanOrEqual(3);
    expect(count((t) => t.nmc.state === 'absent')).toBeGreaterThanOrEqual(4);
    expect(count((t) => t.nmc.state === 'absent' && t.nmc.amountRub === null)).toBe(
      count((t) => t.nmc.state === 'absent'),
    );
  });

  it('covers long titles, long item lists and flags', () => {
    expect(count((t) => t.title.length > 500)).toBeGreaterThanOrEqual(2);
    expect(count((t) => t.items.length === 25)).toBe(1);
    expect(count((t) => !t.deadlineTzVerified)).toBeGreaterThanOrEqual(1);
    expect(count((t) => t.mayExtend)).toBeGreaterThanOrEqual(1);
    expect(count((t) => t.lotNumber !== null)).toBeGreaterThanOrEqual(1);
  });

  it('covers every fixture-backed source, payment kind and quotePrep value', () => {
    const sources = new Set(details.flatMap((t) => t.listings.map((l) => l.source)));
    for (const s of FIXTURE_SOURCES) expect(sources).toContain(s);
    expect(sources).not.toContain('b2bcenter');
    expect(new Set(details.map((t) => t.payment.kind))).toEqual(
      new Set(['prepay', 'postpay', 'mixed', 'unknown']),
    );
    expect(new Set(details.map((t) => t.quotePrep))).toEqual(
      new Set(['not_started', 'needs_data', 'draft', 'final_review']),
    );
  });

  it('spreads admission states and scores', () => {
    const admitted = details.filter((t) => t.admission.state === 'admitted');
    expect(admitted.length).toBeGreaterThanOrEqual(18);
    expect(count((t) => t.admission.state === 'review')).toBeGreaterThanOrEqual(6);
    const excluded = details.filter((t) => t.admission.state === 'excluded');
    expect(excluded.length).toBeGreaterThanOrEqual(4);
    for (const t of excluded) expect(t.admission.reason.length).toBeGreaterThan(0);
    const scores = new Set(admitted.map((t) => t.score));
    for (const s of [1, 2, 3, 4, 5]) expect(scores).toContain(s);
    expect(count((t) => t.recommendation === 'submit')).toBeGreaterThan(0);
  });

  it('keeps the real marketplace examples', () => {
    const find = (src: string, no: string) =>
      details.find((t) => t.listings.some((l) => l.source === src && l.number === no));
    expect(find('tektorg', '963863')).toMatchObject({
      vendors: ['usergate'],
      nmc: { state: 'absent', amountRub: null },
      deadlineAt: '2026-11-30T23:59:00+03:00',
      payment: { kind: 'postpay', days: 7 },
    });
    expect(find('tektorg', '956493')).toMatchObject({
      status: 'excluded',
      archived: true,
      nmc: { amountRub: 18843.36, state: 'known' },
    });
    expect(find('click', '3724')).toMatchObject({ nmc: { amountRub: 12232.17 } });
    expect(find('bidzaar', '401-604')).toMatchObject({
      deadlineAt: '2026-11-27T16:00:00+03:00',
      mayExtend: true,
    });
    expect(find('rts', '10914444')).toMatchObject({ nmc: { amountRub: 11100 }, vendors: ['cryptopro'] });
    expect(find('sber', '56351262')).toMatchObject({
      nmc: { state: 'absent' },
      deadlineAt: '2026-11-30T17:01:00+03:00',
    });
    expect(rows.filter((r) => !r.mock)).toHaveLength(6);
    expect(find('bidzaar', '401-604')?.nmc.state).toBe('absent');
    // The real deadlines (26-30.11) are already past at the mock clock (02.12): expired, so excluded.
    expect(find('bidzaar', '401-604')?.admission).toMatchObject({ state: 'excluded', reason: 'Срок подачи истёк' });
    expect(find('tektorg', '956493')?.admission.state).toBe('excluded');
    expect(rows.find((r) => r.id === 'tnd-02')?.closed).toBe(true);
  });

  it('marks the invented fields of every real record', () => {
    const real = rows.filter((r) => !r.mock);
    for (const r of real) {
      expect(Array.isArray(r._synthetic)).toBe(true);
      expect(r._synthetic!.length).toBeGreaterThan(0);
    }
    const bidzaar = real.find((r) => r.listings[0].number === '401-604')!;
    expect(bidzaar.nmc.amountRub).toBeNull();
    expect(bidzaar.decision).toBeUndefined();
    expect(bidzaar.quoteDraft).toBeUndefined();
    expect(rows.filter((r) => r.mock).every((r) => r._synthetic === undefined)).toBe(true);
  });

  it('does not leak the marker into enriched records', () => {
    for (const d of details) expect(d).not.toHaveProperty('_synthetic');
  });
});

describe('fixture file loader', () => {
  const item = FIXTURES.items[0];

  it('reads snapshotAt and items; the snapshot is the demo clock', () => {
    expect(FIXTURES.snapshotAt.toISOString()).toBe('2026-12-02T06:00:00.000Z');
    expect(DEFAULT_NOW.getTime()).toBe(FIXTURES.snapshotAt.getTime());
    expect(FIXTURES.items.length).toBeGreaterThanOrEqual(28);
  });

  it('parses a custom file', () => {
    const f = parseFixtureFile({ snapshotAt: '2027-01-10T00:00:00Z', items: [item] });
    expect(f.snapshotAt.toISOString()).toBe('2027-01-10T00:00:00.000Z');
    expect(f.items).toHaveLength(1);
  });

  it('derives backend export analysis and keeps the system proposal through the loader', () => {
    const exported = {
      ...item,
      id: 'backend-export',
      nmc: { amountRub: 900_000, state: 'known', vat: 'unknown' },
      deadlineAt: '2026-11-27T13:00:00Z',
      deadlineTzVerified: false,
      payment: { kind: 'prepay', days: 5, basis: 'Предоплата 5 дней' },
      paymentTerms: 'Предоплата 5 дней',
      contractFormat: 'by_invoice',
      hasTechSpec: false,
      admission: { state: 'admitted', reason: 'Сохранённый допуск', conditions: [] },
      requiredDeliveryDays: 10,
      deliveryDaysConfirmed: null,
      quotePrep: 'draft',
      catalogVatUnconfirmed: true,
      quoteDraft: {
        lines: [{ sourceRow: 'source-row-1', sku: 'SKU-1', name: 'License', qty: 1, priceRub: 120 }],
        totalRub: 120,
        createdAt: '2026-11-27T09:00:00Z',
      },
    } as const;

    const loaded = parseFixtureFile({ snapshotAt: '2026-11-27T09:00:00Z', items: [exported] });
    const detail = enrichDetail(loaded.items[0], loaded.snapshotAt);

    expect(TenderDetailSchema.safeParse(detail).success).toBe(true);
    expect(detail.scoreConditions.map((condition) => condition.verdict)).toEqual([
      'yes', 'yes', 'yes', 'unknown', 'unknown',
    ]);
    expect(detail.score).toBe(3);
    expect(detail.risks).toEqual([
      'Часовой пояс срока не подтверждён',
      'НДС цены каталога не подтверждён',
    ]);
    expect(detail.proposal.system.rows[0]).toMatchObject({ id: 'source-row-1', sku: 'SKU-1', vatRate: 22 });
  });

  it('rejects the old bare array, a missing or bad snapshotAt and non-array items', () => {
    expect(() => parseFixtureFile([item])).toThrow();
    expect(() => parseFixtureFile(null)).toThrow();
    expect(() => parseFixtureFile({ items: [] })).toThrow(/snapshotAt/);
    expect(() => parseFixtureFile({ snapshotAt: 'tomorrow', items: [] })).toThrow(/snapshotAt/);
    expect(() => parseFixtureFile({ snapshotAt: '2026-12-02T06:00:00Z', items: {} })).toThrow(/items/);
  });
});
