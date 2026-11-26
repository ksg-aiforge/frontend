import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { Alert, Button, Group, Pagination, Tabs, Text, Title } from '@mantine/core';
import type { Filters } from '@/domain/filters';
import type { SortKey } from '@/domain/queue';
import { isMockApi } from '@/api';
import type { Admission } from '@/model/tender';
import { DemoNotice } from '@/components/DemoNotice';
import { downloadCsv, fetchAllCsv } from '@/features/list/csv';
import { FilterBar } from '@/features/list/FilterBar';
import { DEFAULT_LIST_STATE, mergeQuery, parseListState, saveListQuery, type ListState } from '@/features/list/urlState';
import { TenderTable } from '@/features/list/TenderTable';
import { CommonLayout } from '@/ui/common-layout';
import { ScrollBody } from '@/ui/common-layout/scroll-body';
import { useNow } from '@/hooks/useNow';
import { useResetDemo } from '@/hooks/useTender';
import { useTenders } from '@/hooks/useTenders';
import { formatMsk } from '@/domain/format';
import { ru, SOURCE_LABEL } from '@/i18n/ru';

const PAGE_SIZE = 50;
const DESC_FIRST: SortKey[] = ['score', 'nmc', 'published'];

export function TendersPage() {
  const router = useRouter();
  const now = useNow();
  const reset = useResetDemo();
  // Filters (admission included), sort and page live in the URL query so Back from the card restores the list.
  const [state, setState] = useState<ListState>(DEFAULT_LIST_STATE);
  const [hydrated, setHydrated] = useState(false);
  const { filters, sort, page } = state;
  // Round-1 tabs mirror a single admission value; Task 3 replaces them with a column filter.
  const tab = filters.admission?.length === 1 ? filters.admission[0] : null;

  useEffect(() => {
    if (!router.isReady || hydrated) return;
    setState(parseListState(router.query));
    setHydrated(true);
  }, [router.isReady, router.query, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    saveListQuery(state);
    const query = mergeQuery(router.query, state);
    if (JSON.stringify(query) === JSON.stringify(router.query)) return;
    router.replace({ pathname: router.pathname, query }, undefined, { shallow: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, hydrated]);

  const query = { filters, sort, page, pageSize: PAGE_SIZE };
  const { data, isError, refetch } = useTenders(query, hydrated);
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
    setState((st) => ({
      ...st,
      page: 1,
      sort:
        st.sort?.key !== key
          ? { key, dir: first }
          : st.sort.dir === first
            ? { key, dir: first === 'asc' ? 'desc' : 'asc' }
            : null,
    }));
  };

  const changeFilters = (f: Filters) => setState((st) => ({ ...st, filters: f, page: 1 }));

  const failedSources = data?.sources.filter((s) => !s.ok) ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  return (
    <CommonLayout bleed>
      <ScrollBody>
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
          {isMockApi && (
            <Button variant="default" loading={reset.isLoading} onClick={() => reset.mutate()}>
              {ru.list.resetDemo}
            </Button>
          )}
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

      <Tabs
        value={tab}
        onChange={(v) =>
          setState((st) => ({ ...st, filters: { ...st.filters, admission: [v as Admission['state']] }, page: 1 }))
        }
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

      {pages > 1 && <Pagination total={pages} value={page} onChange={(p) => setState((st) => ({ ...st, page: p }))} />}
    </Group>
      </ScrollBody>
    </CommonLayout>
  );
}

// Client-only: the shell reads localStorage and matchMedia synchronously, which would mismatch the prerendered HTML.
export default dynamic(() => Promise.resolve(TendersPage), { ssr: false });
