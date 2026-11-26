import { Anchor } from '@mantine/core';
import { formatMsk, formatRub } from '@/domain/format';
import { ru } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { isHttpUrl } from './links';
import classes from './card.module.css';

const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} КБ`;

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
              {/* The prototype parses every attached document; the model has no per-file flag. */}
              <span className={classes.note}>{f.parsed}</span>
            </li>
          ))}
        </ul>
      )}
      <h3 className={classes.section}>{f.quoteDraft}</h3>
      {t.quoteDraft ? (
        <div>
          <div className={classes.note}>{formatMsk(t.quoteDraft.createdAt, true)}</div>
          <ul className={classes.list}>
            {t.quoteDraft.lines.map((l, i) => (
              <li key={i}>
                {l.name} — {l.qty} × {formatRub(l.priceRub, 'known')}
              </li>
            ))}
          </ul>
          <p>
            {f.quoteTotal}: {formatRub(t.quoteDraft.totalRub, 'known')}
          </p>
        </div>
      ) : (
        <p>{f.quoteDraftStub}</p>
      )}
    </div>
  );
}
