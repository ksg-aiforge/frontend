import { isArchived } from '@/domain/archive';
import { mskDateKey, formatRub, MSK } from '@/domain/format';
import { STANDARD_VAT_RATE, systemProposal } from '@/domain/proposal';
import catalogJson from '@/fixtures/catalog.json';
import {
  normalizeNmc,
  type Admission,
  type FeedEntry,
  type Decision,
  type FileRef,
  type Item,
  type Nmc,
  type CatalogItem,
  type Proposal,
  type ScoreCondition,
  type Tender,
  type TenderDetail,
} from '@/model/tender';

/** Mock catalogue (src/fixtures/catalog.json, marked `_mock`). */
export const CATALOG: CatalogItem[] = (catalogJson as { items: CatalogItem[] }).items;

/** The КП draft of the first fixture version: priced lines without article or VAT rate. */
export type RawQuoteDraft = {
  lines: { sourceRow?: string; sku?: string; name: string; qty: number; priceRub: number }[];
  totalRub: number;
  createdAt: string;
};

/** Prototype limit for НМЦ, inclusive (robot spec, section 3). */
export const NMC_LIMIT_RUB = 1_000_000;
/** Minimum reserve before the deadline to prepare and check the КП. */
export const SUBMIT_RESERVE_HOURS = 3;

type Verdict = 'yes' | 'no' | 'unknown';
type AdmissionCode = Admission['conditions'][number]['code'];
type ScoreCode = ScoreCondition['code'];

/** Raw fixture entry: source facts only; admission, score and advice are derived. */
export type RawTender = Pick<
  Tender,
  | 'id'
  | 'listings'
  | 'title'
  | 'customer'
  | 'publishedAt'
  | 'deadlineAt'
  | 'deadlineTzVerified'
  | 'mayExtend'
  | 'status'
  | 'vendors'
  | 'payment'
  | 'paymentTerms'
  | 'contractFormat'
  | 'hasTechSpec'
  | 'smbOnly'
  | 'simplifiedSubmission'
  | 'lotNumber'
  | 'offerValidityDays'
  | 'requiredDeliveryDays'
  | 'quotePrep'
> & {
  /** Marketplace НМЦ as published: 0 or null means "no price". */
  nmc: { amountRub: number | null; state?: Nmc['state']; vat?: Nmc['vat'] };
  /** Is the subject infrastructure/industry software; null when the lot is unclear. */
  softwareSubject: boolean | null;
  /** Days in which we can deliver all items; null when not confirmed. */
  deliveryDaysConfirmed: number | null;
  /** Closed / finished procedure: leaves the response list. */
  closed?: boolean;
  closedReason?: string;
  /** Overrides for the human note of a condition. */
  notes?: Partial<Record<AdmissionCode | ScoreCode, string>>;
  mock?: boolean;
  /** Real records only: fields that are NOT from the marketplace (invented for the demo). */
  _synthetic?: string[];
  decision?: Decision | null;
  decisionHistory?: Decision[];
  items?: Item[];
  files?: FileRef[];
  comments?: FeedEntry[];
  /** `null` explicitly means the backend has no system draft; omitted keeps legacy fixture synthesis. */
  quoteDraft?: RawQuoteDraft | null;
  /**
   * Admission saved by the backend (ТЗ, appendix В). When present the mock shows it as it is and does not recompute it
   * from the raw fields; status and score derive from it and the five score facts. Absent: computed (older fixtures).
   */
  admission?: RawAdmission;
  /** A current system proposal contains a saved catalog price whose VAT inclusion is not confirmed. */
  catalogVatUnconfirmed?: boolean;
};

/** The admission of the model, plus the backend's `evaluationState` (`pending`: the analysis is still running). */
export type RawAdmission = Admission & { evaluationState?: string };

const tri = (v: boolean | null, yesWhen: boolean): Verdict =>
  v === null ? 'unknown' : v === yesWhen ? 'yes' : 'no';

const HOUR = 3_600_000;

function admissionOf(raw: RawTender, nmc: Nmc, now: Date): Admission {
  const notes = raw.notes ?? {};
  const nmcVerdict: Verdict =
    nmc.state === 'known' && nmc.amountRub !== null
      ? nmc.amountRub <= NMC_LIMIT_RUB
        ? 'yes'
        : 'no'
      : 'unknown';
  const nmcNote =
    nmcVerdict === 'yes'
      ? `НМЦ ${formatRub(nmc.amountRub, nmc.state)}, в пределах лимита 1 000 000 ₽`
      : nmcVerdict === 'no'
        ? `НМЦ ${formatRub(nmc.amountRub, nmc.state)} выше лимита 1 000 000 ₽`
        : nmc.state === 'unverified'
          ? 'НМЦ не подтверждена площадкой, нужна проверка'
          : 'НМЦ не указана, нужна проверка';

  const conditions: Admission['conditions'] = [
    {
      code: 'software_subject',
      verdict: tri(raw.softwareSubject, true),
      note:
        notes.software_subject ??
        (raw.softwareSubject === null
          ? 'Лот смешанный, ответить только на позиции ПО неясно'
          : raw.softwareSubject
            ? 'Предмет — программное обеспечение'
            : 'Предмет — не программное обеспечение'),
    },
    { code: 'nmc_limit', verdict: nmcVerdict, note: notes.nmc_limit ?? nmcNote },
    {
      code: 'simplified_submission',
      verdict: tri(raw.simplifiedSubmission, true),
      note:
        notes.simplified_submission ??
        (raw.simplifiedSubmission === null
          ? 'Состав заявки не удалось определить'
          : raw.simplifiedSubmission
            ? 'Достаточно КП с ценой и сроком поставки'
            : 'Нужны дополнительные документы, аукцион или обеспечение'),
    },
    {
      code: 'smb_open',
      verdict: tri(raw.smbOnly, false),
      note:
        notes.smb_open ??
        (raw.smbOnly === null
          ? 'Ограничение по МСП выяснить не удалось'
          : raw.smbOnly
            ? 'Участие только для субъектов МСП'
            : 'Участие открыто без ограничения по МСП'),
    },
  ];

  if (raw.closed) {
    return {
      state: 'excluded',
      reason: raw.closedReason ?? 'Процедура закрыта, приём заявок завершён',
      conditions,
    };
  }
  const settled = raw.status === 'submitted' || raw.status === 'won' || raw.status === 'lost';
  if (!settled && new Date(raw.deadlineAt).getTime() < now.getTime()) {
    return { state: 'excluded', reason: 'Срок подачи истёк', conditions };
  }
  const failed = conditions.find((c) => c.verdict === 'no');
  if (failed) return { state: 'excluded', reason: failed.note ?? 'Условие допуска нарушено', conditions };
  const unclear = conditions.find((c) => c.verdict === 'unknown');
  if (unclear) return { state: 'review', reason: unclear.note ?? 'Данных для допуска недостаточно', conditions };
  return { state: 'admitted', reason: 'Все четыре условия допуска подтверждены', conditions };
}

function scoreConditionsOf(raw: RawTender, now: Date): ScoreCondition[] {
  const notes = raw.notes ?? {};
  const { kind, days } = raw.payment;

  const prepayment: Verdict = kind === 'prepay' ? 'yes' : kind === 'postpay' ? 'no' : 'unknown';
  const byInvoice: Verdict =
    raw.contractFormat === 'by_invoice' ? 'yes' : raw.contractFormat === 'unknown' ? 'unknown' : 'no';
  const noSpec = tri(raw.hasTechSpec, false);

  const left = new Date(raw.deadlineAt).getTime() - now.getTime();
  const submit: Verdict = !raw.deadlineTzVerified
    ? 'unknown'
    : left < SUBMIT_RESERVE_HOURS * HOUR
      ? 'no'
      : 'yes';

  let deliver: Verdict = 'unknown';
  if (raw.requiredDeliveryDays !== null && raw.deliveryDaysConfirmed !== null) {
    deliver = raw.deliveryDaysConfirmed <= raw.requiredDeliveryDays ? 'yes' : 'no';
  }

  const payNote =
    kind === 'prepay'
      ? `Предоплата${days !== null ? `, срок ${days} дн.` : ''}`
      : kind === 'postpay'
        ? `Постоплата${days !== null ? ` ${days} дн.` : ''}${raw.payment.basis ? `, ${raw.payment.basis}` : ''}`
        : kind === 'mixed'
          ? `Смешанная оплата${raw.paymentTerms ? `: ${raw.paymentTerms}` : ''}`
          : 'Условия оплаты не определены';
  const contractNote =
    raw.contractFormat === 'by_invoice'
      ? 'Можно работать по счёту'
      : raw.contractFormat === 'supplier_template'
        ? 'Договор по нашему шаблону'
        : raw.contractFormat === 'customer_template'
          ? 'Договор по шаблону заказчика'
          : 'Формат договора не определён';
  const submitNote = !raw.deadlineTzVerified
    ? 'Часовой пояс срока не подтверждён'
    : left < 0
      ? 'Срок подачи истёк'
      : submit === 'no'
        ? 'Запаса на подготовку и проверку не хватает'
        : 'На подготовку хватает времени';
  const deliverNote =
    deliver === 'yes'
      ? `Поставим за ${raw.deliveryDaysConfirmed} дн., требуется до ${raw.requiredDeliveryDays}`
      : deliver === 'no'
        ? `Поставка за ${raw.deliveryDaysConfirmed} дн. не укладывается в ${raw.requiredDeliveryDays}`
        : 'Срок поставки не подтверждён';

  return [
    { code: 'prepayment', verdict: prepayment, note: notes.prepayment ?? payNote },
    { code: 'by_invoice', verdict: byInvoice, note: notes.by_invoice ?? contractNote },
    {
      code: 'no_attached_spec',
      verdict: noSpec,
      note:
        notes.no_attached_spec ??
        (noSpec === 'yes' ? 'Вложенного ТЗ нет' : noSpec === 'no' ? 'К закупке приложено ТЗ' : 'Документы не проверены'),
    },
    { code: 'time_to_submit', verdict: submit, note: notes.time_to_submit ?? submitNote },
    { code: 'time_to_deliver', verdict: deliver, note: notes.time_to_deliver ?? deliverNote },
  ];
}

function daysWord(n: number): string {
  const m10 = n % 10;
  const m100 = n % 100;
  const w = m10 === 1 && m100 !== 11 ? 'день' : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 'дня' : 'дней';
  return `${n} ${w}`;
}

function dayWord(iso: string, now: Date): string {
  const key = mskDateKey(iso);
  const today = mskDateKey(now);
  const tomorrow = mskDateKey(new Date(now.getTime() + 24 * HOUR));
  if (key === today) return 'сегодня';
  if (key === tomorrow) return 'завтра';
  const [y, m, d] = key.split('-');
  return `${d}.${m}.${y}`;
}

function mskClock(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 3 * HOUR);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function explanationOf(
  raw: RawTender,
  admission: Admission,
  score: number | null,
  sc: ScoreCondition[],
  now: Date,
): string {
  if (score === null) {
    return `Балл не считается. ${admission.reason}.`;
  }
  const v = (code: ScoreCode) => sc.find((c) => c.code === code)?.verdict;
  const { kind, days } = raw.payment;
  const pay =
    kind === 'prepay'
      ? `Предоплата${days !== null ? `, срок ${daysWord(days)}` : ''}.`
      : kind === 'postpay'
        ? `Постоплата${days !== null ? ` ${daysWord(days)}` : ''}.`
        : kind === 'mixed'
          ? 'Смешанная оплата.'
          : 'Условия оплаты не определены.';
  const when = `${dayWord(raw.deadlineAt, now)} в ${mskClock(raw.deadlineAt)} ${MSK}`;
  const submit =
    v('time_to_submit') === 'yes'
      ? `Подача ${when}, на подготовку хватает времени.`
      : v('time_to_submit') === 'no'
        ? `Подача ${when}, на подготовку времени не хватает.`
        : `Подача ${when}, пояс срока не подтверждён.`;
  const parts = [
    v('by_invoice') === 'yes' ? 'по счёту' : v('by_invoice') === 'no' ? 'нужен договор' : 'формат договора не определён',
    v('no_attached_spec') === 'yes'
      ? 'без вложенного ТЗ'
      : v('no_attached_spec') === 'no'
        ? 'есть вложенное ТЗ'
        : 'ТЗ не проверено',
    v('time_to_deliver') === 'yes'
      ? 'срок поставки подтверждён'
      : v('time_to_deliver') === 'no'
        ? 'срок поставки не укладывается'
        : 'срок поставки не подтверждён',
  ];
  const tail = `${parts.join(', ')}.`;
  return `${score}/5. ${pay} ${submit} ${tail.charAt(0).toUpperCase()}${tail.slice(1)}`;
}

function risksOf(raw: RawTender, t: Pick<Tender, 'nmc' | 'admission'>, sc: ScoreCondition[], now: Date): string[] {
  const risks: string[] = [];
  const left = new Date(raw.deadlineAt).getTime() - now.getTime();
  const v = (code: ScoreCode) => sc.find((c) => c.code === code)?.verdict;
  if (left < 0) risks.push('Срок подачи истёк');
  else if (v('time_to_submit') === 'no') risks.push('Сжатый срок подачи');
  if (!raw.deadlineTzVerified) risks.push('Часовой пояс срока не подтверждён');
  if (raw.mayExtend) risks.push('Срок может быть продлён автоматически');
  if (t.nmc.state === 'absent') risks.push('НМЦ не указана');
  if (t.nmc.state === 'unverified') risks.push('НМЦ не подтверждена');
  if (raw.payment.kind === 'postpay' && raw.payment.days !== null && raw.payment.days > 7) {
    risks.push(`Отсрочка платежа ${raw.payment.days} дн.`);
  }
  if (raw.hasTechSpec === true) risks.push('Вложенное ТЗ');
  if (raw.contractFormat === 'customer_template') risks.push('Договор по шаблону заказчика');
  if (v('time_to_deliver') === 'no') risks.push('Срок поставки не укладывается в требование');
  if (raw.lotNumber) risks.push(`Лот ${raw.lotNumber}: допуск и КП считаются по лоту`);
  if (t.admission.state === 'review') risks.push('Допуск требует проверки менеджера');
  if (
    raw.catalogVatUnconfirmed &&
    raw.quotePrep === 'draft' &&
    raw.admission?.evaluationState !== 'pending' &&
    raw.status !== 'processing'
  ) {
    risks.push('НДС цены каталога не подтверждён');
  }
  return risks;
}

/**
 * Mock only: the status the system sets. A tender the robot excluded and nobody has worked on starts as `excluded`;
 * one still being analysed stays `processing` and carries no admission result or score yet.
 */
function statusOf(raw: RawTender, admission: Admission, pending = false): Tender['status'] {
  if (raw.status === 'new' && pending) return 'processing';
  if (raw.status === 'new' && admission.state === 'excluded') return 'excluded';
  return raw.status;
}

/** Mock only: derives admission, score, advice and risks from raw facts. */
export function enrichMock(raw: RawTender, now: Date): Tender {
  const nmc = normalizeNmc(raw.nmc);
  // A saved backend verdict wins as it is; the evaluationState is not part of the model's admission.
  const saved = raw.admission;
  const pending = saved?.evaluationState === 'pending';
  const admission: Admission = saved
    ? { state: saved.state, reason: saved.reason, conditions: saved.conditions }
    : raw.status === 'processing'
      ? { state: 'review', reason: 'Анализ ещё выполняется', conditions: admissionOf(raw, nmc, now).conditions }
      : admissionOf(raw, nmc, now);
  const scoreConditions = scoreConditionsOf(raw, now);
  const score =
    admission.state === 'admitted' && !pending && raw.status !== 'processing'
      ? (scoreConditions.filter((c) => c.verdict === 'yes').length as 0 | 1 | 2 | 3 | 4 | 5)
      : null;
  const status = statusOf(raw, admission, pending);
  const recommendation: Tender['recommendation'] =
    admission.state === 'excluded'
      ? 'skip'
      : admission.state === 'admitted' && score !== null && score >= 4
        ? 'submit'
        : 'check';

  return {
    id: raw.id,
    listings: raw.listings,
    title: raw.title,
    customer: raw.customer,
    nmc,
    publishedAt: raw.publishedAt,
    deadlineAt: raw.deadlineAt,
    deadlineTzVerified: raw.deadlineTzVerified,
    mayExtend: raw.mayExtend,
    status,
    archived: isArchived(raw.deadlineAt, now),
    decision: raw.decision ?? null,
    admission,
    score,
    scoreConditions,
    scoreExplanation: explanationOf(raw, admission, score, scoreConditions, now),
    payment: raw.payment,
    lotNumber: raw.lotNumber,
    offerValidityDays: raw.offerValidityDays,
    requiredDeliveryDays: raw.requiredDeliveryDays,
    quotePrep: raw.quotePrep,
    recommendation,
    risks: risksOf(raw, { nmc, admission }, scoreConditions, now),
    vendors: raw.vendors,
    paymentTerms: raw.paymentTerms,
    contractFormat: raw.contractFormat,
    hasTechSpec: raw.hasTechSpec,
    smbOnly: raw.smbOnly,
    simplifiedSubmission: raw.simplifiedSubmission,
    commentsCount: raw.comments?.length ?? 0,
    offerRub: null,
    ...(raw.mock ? { mock: true } : {}),
  };
}

/** A round-1 `quoteDraft` becomes the rows of a system proposal. */
export function proposalFromQuoteDraft(
  id: string,
  items: Item[],
  payment: Tender['payment'],
  quoteDraft: RawQuoteDraft | null | undefined,
): Proposal {
  const built = systemProposal({ id, items, payment });
  if (quoteDraft === undefined) return { system: built, saved: null };
  if (quoteDraft === null) return { system: { ...built, rows: [] }, saved: null };
  const rows = quoteDraft.lines.map((l, i) => {
    const sku = l.sku ?? items.find((it) => it.name === l.name)?.catalogMatch?.sku ?? '';
    return {
      id: l.sourceRow || `${id}-${i}`,
      sku,
      name: l.name,
      qty: l.qty,
      priceRub: l.priceRub,
      vatRate: STANDARD_VAT_RATE,
    };
  });
  return { system: { ...built, rows }, saved: null };
}

/** Fixture `quoteDraft` becomes the system proposal; otherwise it is built from the matched items. */
function proposalOf(raw: RawTender): Proposal {
  return proposalFromQuoteDraft(raw.id, raw.items ?? [], raw.payment, raw.quoteDraft);
}

export function enrichDetail(raw: RawTender, now: Date): TenderDetail {
  return {
    ...enrichMock(raw, now),
    items: raw.items ?? [],
    files: raw.files ?? [],
    comments: raw.comments ?? [],
    decisionHistory: raw.decisionHistory ?? (raw.decision ? [raw.decision] : []),
    proposal: proposalOf(raw),
  };
}
