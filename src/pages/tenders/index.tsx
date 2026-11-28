import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { modals } from '@mantine/modals';
import { IconPlus } from '@tabler/icons-react';
import { api, isMockApi } from '@/api';
import { fetchTendersXlsx } from '@/api/hybrid/adapter';
import type { Filters } from '@/domain/filters';
import { formatMsk } from '@/domain/format';
import type { SortKey } from '@/domain/queue';
import { AddRequestModal } from '@/features/list/AddRequestModal';
import { buildTableColumns, LIST_COLUMNS, LIST_MIN_WIDTH, ListColumnContext, SORT_KEY_BY_COLUMN } from '@/features/list/columns';
import { ListFilters } from '@/features/list/ListFilters';
import { SourcesFailedNotice } from '@/features/list/SourcesFailedNotice';
import { DEFAULT_LIST_STATE, mergeQuery, parseListState, saveListQuery, serializeListState, type ListState } from '@/features/list/urlState';
import { exportFileName, exportTendersXlsx } from '@/features/export/xlsx';
import { useNow } from '@/hooks/useNow';
import { useStatusChangeDialog } from '@/features/status/useStatusChangeDialog';
import { useDeleteTender, useResetDemo } from '@/hooks/useTender';
import { flattenTenderPages, useTenderCount, useTenders } from '@/hooks/useTenders';
import { ru, SOURCE_LABEL } from '@/i18n/ru';
import type { TenderStatus, TenderSummary } from '@/model/tender';
import { IconDownload } from '@/ui/assets/icons';
import { Button } from '@/ui/button';
import { CommentThread } from '@/features/comments/CommentThread';
import { CommentsDrawer } from '@/ui/comments-drawer';
import { CommonLayout } from '@/ui/common-layout';
import { downloadBlob } from '@/ui/download';
import { ListHeader } from '@/ui/list-header';
import { useNotifications } from '@/ui/notification';
import { ResetFiltersButton } from '@/ui/reset-filters-button';
import { Table } from '@/ui/table';
import { Loader } from '@/ui/loader';
import classes from '@/features/list/list.module.css';
import { useMutationError } from '@/hooks/useMutationError';

const PAGE_SIZE = 50;
const EXPORT_PAGE_SIZE = 200;
const DESC_FIRST: SortKey[] = ['score', 'nmc', 'offer', 'published'];
const COLUMN_BY_SORT_KEY = Object.fromEntries(Object.entries(SORT_KEY_BY_COLUMN).map(([id, key]) => [key, id]));
const savedListScroll = new Map<string, number>();

/** Any filter in the URL is an active filter (sort is not a filter). */
const hasActiveFilters = (filters: Filters) => Object.keys(serializeListState({ ...DEFAULT_LIST_STATE, filters })).length > 0;

export function TendersPage() {
  const router = useRouter();
  const now = useNow();
  const reset = useResetDemo();
  const statusDialog = useStatusChangeDialog();
  const deleteMutation = useDeleteTender();
  const { showNotification } = useNotifications();
  const showMutationError = useMutationError();
  // Filters (archive flag included) and sort live in the URL query so Back from the card restores the list.
  const [state, setState] = useState<ListState>(DEFAULT_LIST_STATE);
  const [hydrated, setHydrated] = useState(false);
  const { filters, sort } = state;
  const [addOpen, setAddOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [commentsLastId, setCommentsLastId] = useState<string | null>(null);
  const scrollScope = useMemo(() => JSON.stringify({ filters, sort }), [filters, sort]);
  const initialScrollTop = useMemo(() => {
    const value = savedListScroll.get(scrollScope) ?? 0;
    savedListScroll.delete(scrollScope);
    return value;
  }, [scrollScope]);
  const currentScrollTop = useRef(initialScrollTop);
  useEffect(() => {
    currentScrollTop.current = initialScrollTop;
  }, [initialScrollTop]);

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

  // `?reset=1` brings the demo data back to the fixtures (the button for it is gone from the page).
  const resetDone = useRef(false);
  useEffect(() => {
    if (!hydrated || resetDone.current || router.query.reset !== '1' || !isMockApi) return;
    resetDone.current = true;
    reset.mutateAsync().finally(() => {
      const { reset: _drop, ...rest } = router.query;
      router.replace({ pathname: router.pathname, query: rest }, undefined, { shallow: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, router.query.reset]);

  const query = { filters, sort, page: 1, pageSize: PAGE_SIZE };
  const count = useTenderCount(filters, hydrated);
  const {
    data, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage,
  } = useTenders(query, hydrated);
  const pages = data?.pages ?? [];
  const items = useMemo(() => flattenTenderPages(pages), [pages]);
  const latestPage = pages[pages.length - 1];
  const fetchingNext = useRef(false);
  const fetchGeneration = useRef(0);
  const [nextPageError, setNextPageError] = useState(false);
  useEffect(() => {
    fetchGeneration.current += 1;
    fetchingNext.current = false;
    setNextPageError(false);
  }, [filters, sort]);
  const fetchMore = useCallback(async () => {
    if (!hasNextPage || fetchingNext.current) return;
    const generation = fetchGeneration.current;
    fetchingNext.current = true;
    try {
      const result = await fetchNextPage();
      if (generation === fetchGeneration.current) setNextPageError(result.isError);
    } finally {
      if (generation === fetchGeneration.current) fetchingNext.current = false;
    }
  }, [fetchNextPage, hasNextPage, pages.length]);

  const onSort = useCallback((columnId: string) => {
    const key = SORT_KEY_BY_COLUMN[columnId];
    if (!key) return;
    // Header click cycles: first direction, opposite direction, back to the default queue order.
    const first = DESC_FIRST.includes(key) ? 'desc' : 'asc';
    savedListScroll.clear();
    setState((st) => ({
      ...st,
      sort:
        st.sort?.key !== key
          ? { key, dir: first }
          : st.sort.dir === first
            ? { key, dir: first === 'asc' ? 'desc' : 'asc' }
            : null,
    }));
  }, []);

  const changeFilters = (f: Filters) => {
    savedListScroll.clear();
    setState((st) => ({ ...st, filters: f }));
  };
  const resetFilters = () => {
    savedListScroll.clear();
    setState((st) => ({ ...st, filters: DEFAULT_LIST_STATE.filters }));
  };

  // A status choice opens the shared dialog (comment, then save); the dialog owns the optimistic value and the rollback.
  const requestRef = useRef(statusDialog.request);
  requestRef.current = statusDialog.request;
  const changeStatus = useCallback((id: string, to: TenderStatus, from: TenderStatus) => requestRef.current({ id, from, to }), []);

  const toggleComments = useCallback((id: string) => {
    setCommentsLastId(id);
    setCommentsOpenId((cur) => (cur === id ? null : id));
  }, []);

  // Delete asks first (Dealmate's confirmation modal); the row stays until the API call has succeeded.
  const tableWrapRef = useRef<HTMLDivElement>(null);
  const dataRef = useRef(items);
  dataRef.current = items;
  const deleteRef = useRef(deleteMutation.mutateAsync);
  deleteRef.current = deleteMutation.mutateAsync;
  const askDelete = useCallback(
    (t: TenderSummary) => {
      modals.openContextModal({
        modal: 'confirmationModal',
        title: ru.list.delete.title,
        centered: true,
        innerProps: {
          message: ru.list.delete.text(t.listings[0].number),
          confirmLabel: ru.list.delete.confirm,
          cancelLabel: ru.list.delete.cancel,
          confirmKind: 'danger',
          onConfirm: async () => {
            const index = dataRef.current.findIndex((x) => x.id === t.id);
            try {
              await deleteRef.current(t.id);
            } catch (e) {
              showMutationError(e, ru.list.delete.failed, t.id);
              throw e;
            }
            setCommentsOpenId((cur) => (cur === t.id ? null : cur));
            // The modal closes after this returns and gives focus back to the removed button: move it to the row that took its place.
            window.setTimeout(() => {
              const wrap = tableWrapRef.current;
              const buttons = wrap?.querySelectorAll<HTMLElement>('tbody button.table-action');
              const i = Math.max(index, 0);
              (buttons && buttons.length ? buttons[Math.min(i, buttons.length - 1)] : wrap)?.focus();
            }, 300);
          },
        },
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showMutationError],
  );

  const rememberListPosition = useCallback(() => {
    savedListScroll.set(scrollScope, currentScrollTop.current);
  }, [scrollScope]);
  const openTender = useCallback((tender: TenderSummary) => {
    rememberListPosition();
    router.push(`/tenders/${tender.id}`);
  }, [rememberListPosition, router]);

  const columns = useMemo(() => buildTableColumns(), []);
  const cellContext = useMemo(
    () => ({
      now,
      pendingStatus: statusDialog.pending,
      commentsOpenId,
      onStatusChange: changeStatus,
      onToggleComments: toggleComments,
      onBeforeOpenTender: rememberListPosition,
      onDelete: askDelete,
    }),
    [now, statusDialog.pending, commentsOpenId, changeStatus, toggleComments, rememberListPosition, askDelete],
  );

  const exportAll = async () => {
    setExporting(true);
    try {
      if (!isMockApi) {
        const { blob, fileName } = await fetchTendersXlsx({ filters, sort }, LIST_COLUMNS.map(({ id }) => id));
        downloadBlob(blob, fileName ?? exportFileName(now));
        return;
      }
      const exported = new Map<string, TenderSummary>();
      const seenTokens = new Set<string>();
      let pageToken: string | undefined;
      do {
        const page = await api.listTenders({ ...query, pageSize: EXPORT_PAGE_SIZE, pageToken, now });
        page.items.forEach((item) => exported.set(item.id, item));
        pageToken = page.nextPageToken;
        if (pageToken && seenTokens.has(pageToken)) throw new Error('repeated page token');
        if (pageToken) seenTokens.add(pageToken);
      } while (pageToken);
      await exportTendersXlsx<TenderSummary>(
        [...exported.values()],
        LIST_COLUMNS.map((c) => ({ header: c.header, text: c.text, width: c.id === 'title' ? 48 : c.id === 'customer' ? 30 : 18 })),
        now,
      );
    } catch {
      showNotification({ type: 'error', message: ru.list.exportError });
    } finally {
      setExporting(false);
    }
  };

  const failedSources = latestPage?.sources.filter((s) => !s.ok) ?? [];
  const failedKey = failedSources.map((s) => s.source).sort().join(',');
  // Plain component state: the notice comes back on a reload, and when the set of failed sources changes.
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  useEffect(() => setDismissedKey(null), [failedKey]);
  const noticeText = ru.list.sourcesFailed(failedSources.map((s) => SOURCE_LABEL[s.source]).join(', '));
  return (
    <CommonLayout bleed>
      <ListHeader
        title={ru.list.title}
        count={count.data}
        countForms={ru.list.titleForms}
        reset={
          <>
            {latestPage && (
              <span className={classes.updated}>
                {ru.list.updatedAt} {formatMsk(latestPage.updatedAt, true)}
              </span>
            )}
            <ResetFiltersButton visible={hasActiveFilters(filters)} label={ru.list.resetFilters} onReset={resetFilters} />
          </>
        }
        notice={
          failedKey && dismissedKey !== failedKey ? (
            <SourcesFailedNotice text={noticeText} onClose={() => setDismissedKey(failedKey)} />
          ) : undefined
        }
        actions={
          <>
            <Button kind="secondary" disabled={!data} loading={exporting} onClick={exportAll} leftSection={<IconDownload width={14} height={14} stroke={2} />}>
              {ru.list.export}
            </Button>
            <Button leftSection={<IconPlus size={14} stroke={2} />} onClick={() => setAddOpen(true)}>
              {ru.list.add}
            </Button>
          </>
        }
      />
      <ListFilters value={filters} onChange={changeFilters} />
      {isError && !data ? (
        <div className={classes.stateBox}>
          <div>{ru.list.error}</div>
          <Button kind="secondary" mt="xs" onClick={() => refetch()}>
            {ru.list.retry}
          </Button>
        </div>
      ) : (
        <div className={classes.tableWrap} ref={tableWrapRef} tabIndex={-1}>
          <ListColumnContext.Provider value={cellContext}>
            <Table<TenderSummary>
              key={scrollScope}
              columns={columns}
              data={items}
              getRowId={(t) => t.id}
              density="compact"
              loading={!data}
              emptyText={ru.list.empty}
              onRowClick={openTender}
              sort={sort ? { id: COLUMN_BY_SORT_KEY[sort.key] ?? sort.key, dir: sort.dir } : null}
              onSort={onSort}
              minWidth={LIST_MIN_WIDTH}
              fetchMore={hasNextPage && !isFetchingNextPage && !nextPageError ? fetchMore : undefined}
              initialScrollTop={initialScrollTop}
              onScrollPositionChange={({ y }) => { currentScrollTop.current = y; }}
            />
          </ListColumnContext.Provider>
        </div>
      )}
      {isFetchingNextPage && (
        <div className={classes.stateBox}>
          <Loader size="sm" />
          <div>{ru.list.loading}</div>
        </div>
      )}
      {nextPageError && (
        <div className={classes.stateBox}>
          <div>{ru.list.error}</div>
          <Button kind="secondary" mt="xs" onClick={() => fetchMore()}>
            {ru.list.retry}
          </Button>
        </div>
      )}
      {(commentsOpenId ?? commentsLastId) && (
        <CommentsDrawer
          title={ru.comments.title}
          closeLabel={ru.comments.close}
          opened={commentsOpenId !== null}
          onClose={() => setCommentsOpenId(null)}
          ignoreOutsideSelector="[data-comments-button]"
        >
          <CommentThread key={(commentsOpenId ?? commentsLastId)!} tenderId={(commentsOpenId ?? commentsLastId)!} />
        </CommentsDrawer>
      )}
      <AddRequestModal opened={addOpen} onClose={() => setAddOpen(false)} />
    </CommonLayout>
  );
}

// Client-only: the shell reads localStorage and matchMedia synchronously, which would mismatch the prerendered HTML.
export default dynamic(() => Promise.resolve(TendersPage), { ssr: false });
