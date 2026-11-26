import { useState } from 'react';
import { useRouter } from 'next/router';
import { Alert, Button, Group, Pagination, Tabs, Text, Title } from '@mantine/core';
import type { Filters } from '@/domain/filters';
import type { SortKey } from '@/domain/queue';
import { DemoNotice } from '@/components/DemoNotice';
import { Counters } from '@/features/list/Counters';
import { downloadCsv, fetchAllCsv } from '@/features/list/csv';
import { FilterBar } from '@/features/list/FilterBar';
import { TenderTable, type Sort } from '@/features/list/TenderTable';
import { useNow } from '@/hooks/useNow';
import { useResetDemo } from '@/hooks/useTender';
import { useTenders } from '@/hooks/useTenders';
import { formatMsk } from '@/domain/format';
import { ru, SOURCE_LABEL } from '@/i18n/ru';

type Tab = 'admitted' | 'review' | 'excluded';

const PAGE_SIZE = 50;
const DESC_FIRST: SortKey[] = ['score', 'nmc', 'published'];

export default function TendersPage() {
  const router = useRouter();
  const now = useNow();
  const reset = useResetDemo();
  const [tab, setTab] = useState<Tab>('admitted');
  const [filters, setFilters] = useState<Filters>({});
  const [sort, setSort] = useState<Sort>(null);
  const [page, setPage] = useState(1);

  const query = { filters: { ...filters, admission: [tab] }, sort, page, pageSize: PAGE_SIZE };
  const { data, isError, refetch } = useTenders(query);
  const [exporting, setExporting] = useState(false);

  // Exports every row of the current tab, filters and sort, not only the visible page.
  const exportAll = async () => {
    setExporting(true);
    try {
      downloadCsv(await fetchAllCsv({ ...query, now }));
    } finally {
      setExporting(false);
    }
  };

  // Header click cycles: first direction, opposite direction, back to the default queue order.
  const onSort = (key: SortKey) => {
    const first = DESC_FIRST.includes(key) ? 'desc' : 'asc';
    setSort((s) =>
      s?.key !== key
        ? { key, dir: first }
        : s.dir === first
          ? { key, dir: first === 'asc' ? 'desc' : 'asc' }
          : null,
    );
    setPage(1);
  };

  const changeFilters = (f: Filters) => {
    setFilters(f);
    setPage(1);
  };

  const failedSources = data?.sources.filter((s) => !s.ok) ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <Group align="stretch" gap="md" p="md" style={{ flexDirection: 'column', alignItems: 'stretch', minWidth: 0 }}>
      <DemoNotice />
      <Group justify="space-between">
        <Group gap="sm" align="baseline">
          <Title order={1}>{ru.list.title}</Title>
          {data && <Text c="dimmed">{data.total}</Text>}
        </Group>
        <Group gap="xs">
          <Button
            variant="default"
            disabled={!data}
            loading={exporting}
            onClick={exportAll}
          >
            {ru.list.exportCsv}
          </Button>
          <Button variant="default" loading={reset.isLoading} onClick={() => reset.mutate()}>
            {ru.list.resetDemo}
          </Button>
        </Group>
      </Group>

      {data && (
        <Text size="xs" c="dimmed">
          {ru.list.updatedAt} {formatMsk(data.updatedAt, true)}
        </Text>
      )}
      {failedSources.length > 0 && (
        <Alert variant="light" color="red" py={6} role="alert">
          {ru.list.sourcesFailed(failedSources.map((s) => SOURCE_LABEL[s.source]).join(', '))}
        </Alert>
      )}

      <Counters
        counters={data?.counters}
        active={filters.quick}
        onToggle={(quick) => changeFilters({ ...filters, quick })}
      />

      <Tabs
        value={tab}
        onChange={(v) => {
          setTab(v as Tab);
          setPage(1);
        }}
      >
        <Tabs.List>
          <Tabs.Tab value="admitted">{ru.list.tabs.admitted}</Tabs.Tab>
          <Tabs.Tab value="review">{ru.list.tabs.review}</Tabs.Tab>
          <Tabs.Tab value="excluded">{ru.list.tabs.excluded}</Tabs.Tab>
        </Tabs.List>
      </Tabs>

      <FilterBar value={filters} onChange={changeFilters} />

      <TenderTable
        items={data?.items ?? []}
        now={now}
        sort={sort}
        onSort={onSort}
        onOpen={(id) => router.push(`/tenders/${id}`)}
        state={data ? 'ready' : isError ? 'error' : 'loading'}
        onRetry={() => refetch()}
      />

      {pages > 1 && <Pagination total={pages} value={page} onChange={setPage} />}
    </Group>
  );
}
