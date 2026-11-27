import { useLayoutEffect, useRef, useState } from 'react';
import { IconCheck, IconQuestionMark, IconX } from '@tabler/icons-react';
import { VisuallyHidden } from '@mantine/core';
import cx from 'clsx';
import { formatMsk, formatRub, NO_NMC } from '@/domain/format';
import { deadlineLeft } from '@/features/list/DeadlineCell';
import { scoreText, toneOf } from '@/features/list/ScoreTag';
import cellClasses from '@/ui/table/cell.module.css';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS, TruncatedText } from '@/ui/truncated-text';
import { useNow } from '@/hooks/useNow';
import {
  ADMISSION_CONDITION_LABEL,
  CONTRACT_FORMAT_LABEL,
  PAYMENT_KIND_LABEL,
  RECOMMENDATION_LABEL,
  ru,
  SCORE_CONDITION_LABEL,
  SOURCE_LABEL,
  VENDOR_LABEL,
} from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { cardText } from './strings';
import classes from './card.module.css';

const VERDICT_ICON = { yes: IconCheck, no: IconX, unknown: IconQuestionMark } as const;
type Verdict = keyof typeof VERDICT_ICON;

type Criterion = { code: string; label: string; verdict: Verdict; note?: string };

/**
 * One list of criteria: an icon (match / mismatch / unknown), the short label and, only when the criterion is not
 * matched, the reason as a lighter extra line; a long reason is in the tooltip.
 */
function Criteria({ testId, rows }: { testId: string; rows: Criterion[] }) {
  return (
    <>
      {rows.map((r) => {
        const Icon = VERDICT_ICON[r.verdict];
        const note = r.verdict !== 'yes' ? r.note : undefined;
        return (
          <li key={r.code} className={classes.criterion}>
            <span className={classes.mark} data-testid={testId} data-verdict={r.verdict} aria-hidden="true">
              <Icon size={16} stroke={1.8} />
            </span>
            <VisuallyHidden>{ru.card.analysis.verdict[r.verdict]}</VisuallyHidden>
            <span className={classes.criterionText}>
              <span>{r.label}</span>
              {/* The reason is one line with an ellipsis; its full text shows (at once) only when it is really cut off. */}
              {note && <TruncatedText className={classes.caption}>{note}</TruncatedText>}
            </span>
          </li>
        );
      })}
    </>
  );
}

/** One field per row: an emphasised small label, the value in regular text, extra lines in the lighter caption style. */
function Field({ label, children, testId }: { label: string; children: React.ReactNode; testId?: string }) {
  return (
    <div className={classes.field} data-testid={testId}>
      <dt className={classes.label}>{label}</dt>
      <dd className={classes.value}>{children}</dd>
    </div>
  );
}

const Caption = ({ children, tone }: { children: React.ReactNode; tone?: string }) => (
  <span className={cx(classes.caption, tone && cellClasses.dateDay)} data-tone={tone}>
    {children}
  </span>
);

const days = (n: number | null) => (n === null ? cardText.info.none : cardText.info.days(n));

/** «НМЦ» for the key block: the amount, or a dash when there is none; the nuance goes to its own caption line. */
function nmcView(t: TenderDetail) {
  const i = cardText.info;
  const known = t.nmc.state !== 'absent' && t.nmc.amountRub !== null && t.nmc.amountRub > 0;
  if (!known) return { value: i.none, note: NO_NMC };
  const note = [t.nmc.state === 'unverified' ? i.nmcUnverified : '', i.nmcVat[t.nmc.vat]].filter(Boolean).join('; ');
  return { value: formatRub(t.nmc.amountRub, 'known'), note };
}

/** The procurement title, two lines at most; the full title shows in a tooltip only when the clamp really cut it. */
function ClampedTitle({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [cut, setCut] = useState(false);
  return (
    <Tooltip {...CELL_TOOLTIP_PROPS} label={text} disabled={!cut}>
      <h2
        ref={ref}
        className={classes.title}
        onMouseEnter={() => setCut(!!ref.current && ref.current.scrollHeight > ref.current.clientHeight)}
      >
        {text}
      </h2>
    </Tooltip>
  );
}

/** Left block: everything known about the tender. The block heading is the procurement title. */
export function InfoBlock({ tender: t }: { tender: TenderDetail }) {
  const now = useNow();
  const i = cardText.info;
  const nmc = nmcView(t);
  const left = deadlineLeft(t.deadlineAt, now);
  const payment = [PAYMENT_KIND_LABEL[t.payment.kind], t.payment.days !== null && i.paymentDays(t.payment.days)]
    .filter(Boolean)
    .join(', ');
  const vendors = t.vendors.map((v) => VENDOR_LABEL[v]).join(', ');
  const paymentNote = t.payment.basis ?? t.paymentTerms ?? undefined;
  return (
    <section className={classes.block} data-testid="info-block" aria-label={i.title}>
      <ClampedTitle text={t.title} />
      <div className={classes.key}>
        <div data-testid="nmc-key">
          <div className={classes.keyValue}>{nmc.value}</div>
          {nmc.note && <Caption>{nmc.note}</Caption>}
        </div>
        <div className={classes.keyVendor}>{vendors || i.none}</div>
      </div>
      <dl className={classes.facts}>
        <Field label={i.customer}>
          {t.customer.name}
          {t.customer.region && <Caption>{t.customer.region}</Caption>}
        </Field>
        <Field label={i.deadline}>
          <span data-testid="deadline-cell" data-urgency={left.level}>
            {formatMsk(t.deadlineAt, t.deadlineTzVerified)}
          </span>
          <Caption tone={left.tone}>{left.text}</Caption>
          {t.mayExtend && <Caption>{i.mayExtend}</Caption>}
        </Field>
        <Field label={i.delivery}>{days(t.requiredDeliveryDays)}</Field>
        <Field label={i.payment}>
          <span>{payment}</span>
          {paymentNote && <Caption>{paymentNote}</Caption>}
        </Field>
        <Field label={i.contract}>{CONTRACT_FORMAT_LABEL[t.contractFormat]}</Field>
        <Field label={i.listings}>
          {t.listings.map((l) => (
            <span key={`${l.source}-${l.number}`} className={classes.line}>
              {SOURCE_LABEL[l.source]} {l.number}
            </span>
          ))}
        </Field>
        <Field label={i.itemsCount}>{t.items.length}</Field>
        <Field label={i.subject}>
          <ul className={classes.items} data-testid="items-scroll" tabIndex={0}>
            {t.items.map((it, k) => (
              <li key={k}>{`${it.name}, ${it.qty} ${it.unit}`}</li>
            ))}
          </ul>
        </Field>
      </dl>
    </section>
  );
}

/**
 * Right block: «Анализ» with the score digit beside the title, one list of criteria (priority conditions and the
 * four admission conditions) and one «Итог» line: the score and the recommendation.
 */
export function AnalysisBlock({ tender: t }: { tender: TenderDetail }) {
  const a = cardText.analysis;
  const summary = [t.score === null ? '' : a.scoreOf(t.score), RECOMMENDATION_LABEL[t.recommendation]]
    .filter(Boolean)
    .join(', ');
  const hint = [t.admission.reason, t.scoreExplanation].filter(Boolean).join('\n');
  return (
    <section className={classes.block} data-testid="analysis-block" aria-label={a.title}>
      <div className={classes.analysisHead}>
        <h2 className={classes.title}>{a.title}</h2>
        <Tooltip {...CELL_TOOLTIP_PROPS} position="bottom-start" label={t.scoreExplanation} disabled={!t.scoreExplanation}>
          <span
            className={t.score === null ? classes.scoreNone : cellClasses.priority}
            data-priority={t.score === null ? undefined : toneOf(t.score)}
            data-testid="score-digit"
            tabIndex={t.scoreExplanation ? 0 : undefined}
          >
            {scoreText(t.score)}
          </span>
        </Tooltip>
      </div>
      <ul className={classes.criteria}>
        <Criteria testId="score-mark" rows={t.scoreConditions.map((c) => ({ ...c, label: SCORE_CONDITION_LABEL[c.code] }))} />
        <Criteria
          testId="admission-mark"
          rows={t.admission.conditions.map((c) => ({ ...c, label: ADMISSION_CONDITION_LABEL[c.code] }))}
        />
      </ul>
      <Tooltip {...CELL_TOOLTIP_PROPS} label={hint} disabled={!hint} styles={{ tooltip: { whiteSpace: 'pre-line' } }}>
        <p className={classes.summary} data-testid="summary" tabIndex={hint ? 0 : undefined}>
          {a.summary}: {summary}
        </p>
      </Tooltip>
      {t.risks.length > 0 && (
        <p className={classes.caption} data-testid="risks">
          {a.risks}: {t.risks.join('; ')}
        </p>
      )}
    </section>
  );
}

const WIDE_MIN_PX = 760;

/**
 * Обзор: stacked when the left half is narrower than 760 px, side by side from 760 px.
 * Decided by the real width of the half (ResizeObserver), not the window: the sidebar and the split change it.
 */
export function Overview({ tender }: { tender: TenderDetail }) {
  const ref = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setWide(el.clientWidth >= WIDE_MIN_PX);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={ref} className={classes.overview} data-wide={wide || undefined} data-testid="overview">
      <InfoBlock tender={tender} />
      <AnalysisBlock tender={tender} />
    </div>
  );
}
