import { useLayoutEffect, useRef, useState } from 'react';
import { Tooltip, VisuallyHidden } from '@mantine/core';
import { DeadlineCell } from '@/features/list/DeadlineCell';
import { NmcCell } from '@/features/list/NmcCell';
import { formatRub } from '@/domain/format';
import { scoreText, toneOf } from '@/features/list/ScoreTag';
import cellClasses from '@/ui/table/cell.module.css';
import { isHttpUrl } from '@/domain/url';
import { useNow } from '@/hooks/useNow';
import {
  ADMISSION_CONDITION_LABEL,
  ADMISSION_LABEL,
  CONTRACT_FORMAT_LABEL,
  PAYMENT_KIND_LABEL,
  RECOMMENDATION_LABEL,
  ru,
  SCORE_CONDITION_LABEL,
  SOURCE_LABEL,
  VENDOR_LABEL,
} from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { DecisionControls } from './DecisionControls';
import { cardText } from './strings';
import classes from './card.module.css';

const MARK = { yes: '✓', no: '✗', unknown: '?' } as const;
type Verdict = keyof typeof MARK;

function Verdicts({
  testId,
  rows,
}: {
  testId: string;
  rows: { code: string; label: string; verdict: Verdict; note?: string }[];
}) {
  return (
    <ul className={classes.verdicts}>
      {rows.map((r) => (
        <Tooltip key={r.code} label={r.note} disabled={!r.note} multiline maw={320} withArrow>
          <li className={classes.verdict} tabIndex={r.note ? 0 : undefined}>
            <span className={classes.mark} data-testid={testId} data-verdict={r.verdict} aria-hidden="true">
              {MARK[r.verdict]}
            </span>
            <VisuallyHidden>{ru.card.analysis.verdict[r.verdict]}</VisuallyHidden>
            <span className={classes.verdictLabel}>{r.label}</span>
          </li>
        </Tooltip>
      ))}
    </ul>
  );
}

function Fact({ label, children, full }: { label: string; children: React.ReactNode; full?: boolean }) {
  return (
    <div className={classes.fact} data-full={full || undefined}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const days = (n: number | null) => (n === null ? cardText.info.none : cardText.info.days(n));

/** Left block: everything known about the tender. Sub-title is the procurement title. */
export function InfoBlock({ tender: t }: { tender: TenderDetail }) {
  const now = useNow();
  const i = cardText.info;
  const payment = [
    PAYMENT_KIND_LABEL[t.payment.kind],
    t.payment.days !== null && i.paymentDays(t.payment.days),
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <section className={classes.block} data-testid="info-block" aria-label={t.title}>
      <h2 className={classes.subTitle} title={t.title}>
        {t.title}
      </h2>
      <dl className={classes.facts}>
        <Fact label={i.customer} full>
          {t.customer.name}
          {t.customer.region ? <span className={classes.note}> · {t.customer.region}</span> : null}
        </Fact>
        <Fact label={i.nmc}>
          <NmcCell nmc={t.nmc} />
        </Fact>
        <Fact label={i.deadline}>
          <DeadlineCell deadlineAt={t.deadlineAt} verified={t.deadlineTzVerified} mayExtend={t.mayExtend} now={now} />
        </Fact>
        <Fact label={i.payment}>
          <span title={t.payment.basis ?? t.paymentTerms ?? undefined}>{payment}</span>
        </Fact>
        <Fact label={i.delivery}>{days(t.requiredDeliveryDays)}</Fact>
        <Fact label={i.contract}>{CONTRACT_FORMAT_LABEL[t.contractFormat]}</Fact>
        <Fact label={i.vendors}>{t.vendors.map((v) => VENDOR_LABEL[v]).join(', ') || i.none}</Fact>
        <Fact label={i.listings} full>
          <span className={classes.inline}>
            {t.listings.map((l) => {
              const label = `${SOURCE_LABEL[l.source]} ${l.number}`;
              return isHttpUrl(l.url) ? (
                <a key={`${l.source}-${l.number}`} href={l.url} target="_blank" rel="noopener noreferrer">
                  {label}
                </a>
              ) : (
                <span key={`${l.source}-${l.number}`}>{label}</span>
              );
            })}
          </span>
        </Fact>
        <Fact label={`${i.items} (${t.items.length})`} full>
          <ul className={classes.items} data-testid="items-scroll" tabIndex={0}>
            {t.items.map((it, k) => (
              <li key={k}>
                {it.name} <span className={classes.note}>— {it.qty} {it.unit}</span>
              </li>
            ))}
          </ul>
        </Fact>
      </dl>
    </section>
  );
}

/** Right block: «Анализ» with the score digit, verdicts, risks, recommendation, decision, matched items. */
export function AnalysisBlock({ tender: t }: { tender: TenderDetail }) {
  const a = cardText.analysis;
  const matched = t.items.filter((it) => it.catalogMatch);
  return (
    <section className={classes.block} data-testid="analysis-block" aria-label={a.title}>
      <div className={classes.analysisHead}>
        <h2 className={classes.subTitle}>{a.title}</h2>
        <Tooltip label={t.scoreExplanation} disabled={!t.scoreExplanation} multiline maw={320} withArrow>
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
      <Verdicts testId="score-mark" rows={t.scoreConditions.map((c) => ({ ...c, label: SCORE_CONDITION_LABEL[c.code] }))} />
      <Tooltip label={t.admission.reason} disabled={!t.admission.reason} multiline maw={360} withArrow>
        <h3 className={classes.admission} tabIndex={t.admission.reason ? 0 : undefined}>
          <span className={classes.note}>{a.admission}: </span>
          {ADMISSION_LABEL[t.admission.state]}
          {t.admission.reason && <span className={classes.note}> — {t.admission.reason}</span>}
        </h3>
      </Tooltip>
      <Verdicts
        testId="admission-mark"
        rows={t.admission.conditions.map((c) => ({ ...c, label: ADMISSION_CONDITION_LABEL[c.code] }))}
      />
      <p className={classes.line} title={t.risks.join('; ')}>
        <span className={classes.note}>{a.recommendation}: </span>
        {RECOMMENDATION_LABEL[t.recommendation]}
        {t.risks.length > 0 && (
          <>
            <span className={classes.note}> · {a.risks}: </span>
            {t.risks.join('; ')}
          </>
        )}
      </p>
      <DecisionControls tender={t} />
      <Tooltip
        disabled={matched.length === 0}
        multiline
        maw={420}
        withArrow
        events={{ hover: true, focus: true, touch: true }}
        label={
          <ul className={classes.tipList} data-testid="matched-items">
            {matched.map((it, k) => (
              <li key={k}>
                {it.catalogMatch!.sku} · {it.catalogMatch!.name} · {formatRub(it.catalogMatch!.priceRub, 'known')}
              </li>
            ))}
          </ul>
        }
      >
        <p className={classes.line} tabIndex={matched.length ? 0 : undefined} data-testid="matched-line">
          <span className={classes.note}>{a.matched}: </span>
          {matched.length === 0 ? a.noMatched : a.matchedCount(matched.length)}
        </p>
      </Tooltip>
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
