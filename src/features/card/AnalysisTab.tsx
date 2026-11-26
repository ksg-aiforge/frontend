import { VisuallyHidden } from '@mantine/core';
import { formatRub } from '@/domain/format';
import {
  ADMISSION_CONDITION_LABEL,
  ADMISSION_LABEL,
  CONTRACT_FORMAT_LABEL,
  PAYMENT_KIND_LABEL,
  QUOTE_PREP_LABEL,
  ru,
  SCORE_CONDITION_LABEL,
} from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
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
        <li key={r.code}>
          <span
            className={classes.mark}
            data-testid={testId}
            data-verdict={r.verdict}
            aria-hidden="true"
          >
            {MARK[r.verdict]}
          </span>
          <VisuallyHidden>{ru.card.analysis.verdict[r.verdict]}</VisuallyHidden>
          <span>{r.label}</span>
          {r.note && <span className={classes.note}> — {r.note}</span>}
        </li>
      ))}
    </ul>
  );
}

export function AnalysisTab({ tender: t }: { tender: TenderDetail }) {
  const a = ru.card.analysis;
  const days = (n: number | null) => (n === null ? a.unknown : a.days(n));
  const payment = [
    PAYMENT_KIND_LABEL[t.payment.kind],
    t.payment.days !== null && a.paymentDays(t.payment.days),
    t.payment.basis && `${a.paymentBasis}: ${t.payment.basis}`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div>
      <h3>
        {a.admission}: {ADMISSION_LABEL[t.admission.state]}
      </h3>
      <p>{t.admission.reason}</p>
      <Verdicts
        testId="admission-mark"
        rows={t.admission.conditions.map((c) => ({
          ...c,
          label: ADMISSION_CONDITION_LABEL[c.code],
        }))}
      />

      <h3 className={classes.section}>
        {a.score}: {t.score === null ? ru.list.scoreNone : `${t.score}/5`}
      </h3>
      <h4>{a.scoreConditions}</h4>
      <Verdicts
        testId="score-mark"
        rows={t.scoreConditions.map((c) => ({ ...c, label: SCORE_CONDITION_LABEL[c.code] }))}
      />
      {t.scoreExplanation && <p>{t.scoreExplanation}</p>}

      <dl className={`${classes.dl} ${classes.section}`}>
        <dt>{a.payment}</dt>
        <dd>{payment}</dd>
        <dt>{a.contractFormat}</dt>
        <dd>{CONTRACT_FORMAT_LABEL[t.contractFormat]}</dd>
        <dt>{a.quotePrep}</dt>
        <dd>{QUOTE_PREP_LABEL[t.quotePrep]}</dd>
        <dt>{a.requiredDelivery}</dt>
        <dd>{days(t.requiredDeliveryDays)}</dd>
        <dt>{a.offerValidity}</dt>
        <dd>{days(t.offerValidityDays)}</dd>
      </dl>

      <h3 className={classes.section}>{a.items}</h3>
      <div className={classes.itemsScroll} data-testid="items-scroll" tabIndex={0}>
        <table className={classes.items}>
          <thead>
            <tr>
              <th>{a.itemName}</th>
              <th>{a.itemQty}</th>
              <th>{a.itemMatch}</th>
            </tr>
          </thead>
          <tbody>
            {t.items.map((it, i) => (
              <tr key={i}>
                <td>{it.name}</td>
                <td>
                  {it.qty} {it.unit}
                </td>
                <td>
                  {it.catalogMatch
                    ? `${it.catalogMatch.sku} · ${it.catalogMatch.name} · ${formatRub(it.catalogMatch.priceRub, 'known')}`
                    : a.noMatch}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
