import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { Anchor, Button, Group, Loader, Tabs } from '@mantine/core';
import { DemoNotice } from '@/components/DemoNotice';
import { AnalysisTab } from '@/features/card/AnalysisTab';
import { CardHeader } from '@/features/card/CardHeader';
import { CommentsTab } from '@/features/card/CommentsTab';
import { FilesTab } from '@/features/card/FilesTab';
import { OverviewTab } from '@/features/card/OverviewTab';
import { SidePanel } from '@/features/card/SidePanel';
import classes from '@/features/card/card.module.css';
import { useListHref } from '@/hooks/useListHref';
import { useNow } from '@/hooks/useNow';
import { useTender } from '@/hooks/useTender';
import { ru } from '@/i18n/ru';
import { CommonLayout } from '@/ui/common-layout';
import { ScrollBody } from '@/ui/common-layout/scroll-body';

function CardView({ id }: { id: string }) {
  const now = useNow();
  const { data, isError, refetch } = useTender(id);
  const listHref = useListHref();

  if (isError) {
    return (
      <div style={{ padding: 16 }}>
        <div>{ru.card.error}</div>
        <Button variant="default" mt="xs" onClick={() => refetch()}>
          {ru.card.retry}
        </Button>
      </div>
    );
  }
  if (data === undefined) return <Loading />;
  if (data === null) {
    return (
      <div style={{ padding: 16 }}>
        <div>{ru.card.notFound}</div>
        <Anchor component={Link} href={listHref}>
          {ru.card.back}
        </Anchor>
      </div>
    );
  }

  return (
    <Group p="md" className={classes.layout}>
      <div className={classes.main}>
        <DemoNotice />
        <CardHeader tender={data} />
        <Tabs defaultValue="overview" mt="md" keepMounted={false}>
          <Tabs.List>
            <Tabs.Tab value="overview">{ru.card.tabs.overview}</Tabs.Tab>
            <Tabs.Tab value="analysis">{ru.card.tabs.analysis}</Tabs.Tab>
            <Tabs.Tab value="files">{ru.card.tabs.files}</Tabs.Tab>
            <Tabs.Tab value="comments">{ru.card.tabs.comments}</Tabs.Tab>
          </Tabs.List>
          <Tabs.Panel value="overview" pt="md">
            <OverviewTab tender={data} />
          </Tabs.Panel>
          <Tabs.Panel value="analysis" pt="md">
            <AnalysisTab tender={data} />
          </Tabs.Panel>
          <Tabs.Panel value="files" pt="md">
            <FilesTab tender={data} />
          </Tabs.Panel>
          <Tabs.Panel value="comments" pt="md">
            <CommentsTab tender={data} />
          </Tabs.Panel>
        </Tabs>
      </div>
      <SidePanel tender={data} now={now} />
    </Group>
  );
}

function Loading() {
  return (
    <div style={{ padding: 16 }}>
      <Loader size="sm" /> <span>{ru.card.loading}</span>
    </div>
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
  return (
    <CommonLayout bleed>
      <ScrollBody>
        <CardRoute />
      </ScrollBody>
    </CommonLayout>
  );
}

// Client-only: the shell reads localStorage and matchMedia synchronously, which would mismatch the prerendered HTML.
export default dynamic(() => Promise.resolve(CardPage), { ssr: false });
