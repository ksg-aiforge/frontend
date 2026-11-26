import { Anchor } from '@mantine/core';
import { formatMsk, formatRub } from '@/domain/format';
import { proposalTotals } from '@/domain/proposal';
import { ru } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { isHttpUrl } from '@/domain/url';
import classes from './card.module.css';

const kb = (n: number) => ru.card.files.sizeKb(Math.max(1, Math.round(n / 1024)));

export function FilesTab({ tender: t }: { tender: TenderDetail }) {
  const f = ru.card.files;
  return (
    <div>
      {t.files.length === 0 ? (
        <p>{f.empty}</p>
      ) : (
        <ul className={classes.list}>
          {t.files.map((file) => (
            <li key={`${file.name}-${file.url}`} className={classes.meta}>
              {isHttpUrl(file.url) ? (
                <Anchor href={file.url} target="_blank" rel="noopener noreferrer">
                  {file.name}
                </Anchor>
              ) : (
                <span>{file.name}</span>
              )}
              {file.sizeBytes !== undefined && <span className={classes.note}>{kb(file.sizeBytes)}</span>}
              {file.parsed === true && <span className={classes.note}>{f.parsed}</span>}
            </li>
          ))}
        </ul>
      )}
      <h3 className={classes.section}>{f.quoteDraft}</h3>
      {t.proposal.saved ? (
        <div>
          <div className={classes.note}>{formatMsk(t.proposal.saved.savedAt, true)}</div>
          <ul className={classes.list}>
            {t.proposal.saved.rows.map((r) => (
              <li key={r.id}>
                {r.name} — {r.qty} × {formatRub(r.priceRub, 'known')}
              </li>
            ))}
          </ul>
          <p>
            {f.quoteTotal}: {formatRub(proposalTotals(t.proposal.saved.rows).totalRub, 'known')}
          </p>
        </div>
      ) : (
        <p>{f.quoteDraftStub}</p>
      )}
    </div>
  );
}
