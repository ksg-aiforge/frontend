import { Anchor } from '@mantine/core';
import { NmcCell } from '@/components/NmcCell';
import { formatMsk } from '@/domain/format';
import { ru, SOURCE_LABEL, VAT_LABEL, VENDOR_LABEL } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { isHttpUrl } from '@/domain/url';
import classes from './card.module.css';

export function OverviewTab({ tender: t }: { tender: TenderDetail }) {
  const o = ru.card.overview;
  const row = (label: string, value: React.ReactNode) => (
    <>
      <dt>{label}</dt>
      <dd>{value ?? o.none}</dd>
    </>
  );
  return (
    <div>
      <dl className={classes.dl}>
        {row(o.lot, t.lotNumber)}
        {row(o.published, formatMsk(t.publishedAt, true))}
        {row(o.deadline, formatMsk(t.deadlineAt, t.deadlineTzVerified))}
        {row(o.customer, t.customer.name)}
        {row(o.inn, t.customer.inn)}
        {row(o.region, t.customer.region)}
        {row(o.nmc, <NmcCell nmc={t.nmc} />)}
        {row(o.vat, VAT_LABEL[t.nmc.vat])}
        {row(o.paymentTerms, t.paymentTerms)}
        {row(o.vendors, t.vendors.map((v) => VENDOR_LABEL[v]).join(', ') || null)}
        {row(o.risks, t.risks.length > 0 ? t.risks.join('; ') : null)}
      </dl>
      <h3 className={classes.section}>{ru.card.listingsTitle}</h3>
      <ul className={classes.list}>
        {t.listings.map((l) => {
          const label = `${SOURCE_LABEL[l.source]} ${l.number}`;
          return (
            <li key={`${l.source}-${l.number}`}>
              {isHttpUrl(l.url) ? (
                <Anchor href={l.url} target="_blank" rel="noopener noreferrer">
                  {label}
                </Anchor>
              ) : (
                label
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
