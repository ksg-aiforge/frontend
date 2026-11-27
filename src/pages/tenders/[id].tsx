import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import type { ReactNode } from 'react';
import { CardBody } from '@/features/card/CardBody';
import { CardTitle } from '@/features/card/CardHeaderParts';
import { StatusSelect } from '@/features/card/StatusSelect';
import { cardText } from '@/features/card/strings';
import { useListHref } from '@/hooks/useListHref';
import { useTender } from '@/hooks/useTender';
import { ru } from '@/i18n/ru';
import { Button } from '@/ui/button';
import { CommonLayout, type HeaderConfig } from '@/ui/common-layout';
import { Loader } from '@/ui/loader';

const centered = { padding: 24, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' } as const;

function Shell({ header, children }: { header: Partial<HeaderConfig>; children: ReactNode }) {
  const listHref = useListHref();
  return (
    <CommonLayout bleed header={{ mode: 'detail', back: { label: cardText.back, href: listHref }, ...header }}>
      {children}
    </CommonLayout>
  );
}

function Loading() {
  return (
    <Shell header={{}}>
      <div style={centered}>
        <Loader size="sm" /> <span>{ru.card.loading}</span>
      </div>
    </Shell>
  );
}

function CardView({ id }: { id: string }) {
  const { data, isError, refetch } = useTender(id);

  if (isError) {
    return (
      <Shell header={{}}>
        <div style={centered}>
          <span>{ru.card.error}</span>
          <Button kind="secondary" size="sm" onClick={() => refetch()}>
            {ru.card.retry}
          </Button>
        </div>
      </Shell>
    );
  }
  if (data === undefined) return <Loading />;
  if (data === null) {
    return (
      <Shell header={{}}>
        <div style={centered}>{ru.card.notFound}</div>
      </Shell>
    );
  }
  return (
    <Shell header={{ title: <CardTitle tender={data} />, actions: <StatusSelect tenderId={data.id} status={data.status} hasQuote={data.proposal.saved !== null} /> }}>
      <CardBody tender={data} />
    </Shell>
  );
}

function CardRoute() {
  const { query, isReady } = useRouter();
  const id = typeof query.id === 'string' ? query.id : null;
  // The dynamic route param is empty during the first render on the client.
  if (!isReady || !id) return <Loading />;
  return <CardView id={id} />;
}

export function CardPage() {
  return <CardRoute />;
}

// Client-only: the shell reads localStorage and matchMedia synchronously, which would mismatch the prerendered HTML.
export default dynamic(() => Promise.resolve(CardPage), { ssr: false });
