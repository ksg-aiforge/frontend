import Link from 'next/link';
import { Anchor, Title } from '@mantine/core';
import { DemoBadge } from '@/components/DemoNotice';
import { SourceBadge } from '@/components/SourceBadge';
import { StatusTag } from '@/components/StatusTag';
import { useListHref } from '@/hooks/useListHref';
import { ru } from '@/i18n/ru';
import type { TenderDetail } from '@/model/tender';
import { isHttpUrl } from '@/domain/url';
import classes from './card.module.css';

export function CardHeader({ tender }: { tender: TenderDetail }) {
  const listHref = useListHref();
  return (
    <header>
      <Anchor component={Link} href={listHref} size="sm">
        {ru.card.back}
      </Anchor>
      <Title order={1} size="h2" mt="xs" className={classes.title} data-testid="card-title">
        {tender.title}
      </Title>
      <div className={classes.meta} style={{ marginTop: 8 }}>
        <span data-testid="card-status">
          <StatusTag status={tender.status} />
        </span>
        {tender.mock && <DemoBadge />}
        {tender.listings.map((l) => (
          <span key={`${l.source}-${l.number}`} className={classes.meta}>
            <SourceBadge source={l.source} />
            <span>{l.number}</span>
            {isHttpUrl(l.url) && (
              <Anchor href={l.url} target="_blank" rel="noopener noreferrer" size="sm">
                {ru.card.original}
              </Anchor>
            )}
          </span>
        ))}
      </div>
    </header>
  );
}
