import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Pagination } from '@mantine/core';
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
import { DEFAULT_LIST_STATE, mergeQuery, parseListState, saveListQuery, serializeListState, type ListState } from '@/features/list/urlState';
import { exportFileName, exportTendersXlsx } from '@/features/export/xlsx';
import { useNow } from '@/hooks/useNow';
import { useStatusChangeDialog } from '@/features/status/useStatusChangeDialog';
import { useDeleteTender, useResetDemo } from '@/hooks/useTender';
import { useTenders } from '@/hooks/useTenders';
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
import classes from '@/features/list/list.module.css';
import { useMutationError } from '@/hooks/useMutationError';

const PAGE_SIZE = 50;
const DESC_FIRST: SortKey[] = ['score', 'nmc', 'offer', 'published'];
const COLUMN_BY_SORT_KEY = Object.fromEntries(Object.entries(SORT_KEY_BY_COLUMN).map(([id, key]) => [key, id]));

/** Any filter in the URL is an active filter (sort and page are not filters). */
const hasActiveFilters = (filters: Filters) => Object.keys(serializeListState({ ...DEFAULT_LIST_STATE, filters })).length > 0;

export function TendersPage() {
  const router = useRouter();
  const now = useNow();
  const reset = useResetDemo();
  const statusDialog = useStatusChangeDialog();
  const deleteMutation = useDeleteTender();
  const { showNotification } = useNotifications();
  const showMutationError = useMutationError();
  // Filters (archive flag included), sort and page live in the URL query so Back from the card restores the list.
  const [state, setState] = useState<ListState>(DEFAULT_LIST_STATE);
  const [hydrated, setHydrated] = useState(false);
  const { filters, sort, page } = state;
  const [addOpen, setAddOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [commentsOpenId, setCommentsOpenId] = useState<string | null>(null);
  const [commentsLastId, setCommentsLastId] = useState<string | null>(null);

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

  const tokenScope = useMemo(() => JSON.stringify({ filters, sort, pageSize: PAGE_SIZE }), [filters, sort]);
  const pageTokens = useRef<{ scope: string; byPage: Map<number, string> }>({ scope: tokenScope, byPage: new Map() });
  if (pageTokens.current.scope !== tokenScope) {
    pageTokens.current = { scope: tokenScope, byPage: new Map() };
  }
  const query = { filters, sort, page, pageSize: PAGE_SIZE, pageToken: pageTokens.current.byPage.get(page) };
  const { data, isError, refetch } = useTenders(query, hydrated);

  const changePage = useCallback((nextPage: number) => {
    if (nextPage === page + 1) {
      if (data?.nextPageToken) pageTokens.current.byPage.set(nextPage, data.nextPageToken);
      else pageTokens.current.byPage.delete(nextPage);
    }
    setState((st) => ({ ...st, page: nextPage }));
  }, [data?.nextPageToken, page]);

  const onSort = useCallback((columnId: string) => {
    const key = SORT_KEY_BY_COLUMN[columnId];
    if (!key) return;
    // Header click cycles: first direction, opposite direction, back to the default queue order.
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
  }, []);

  const changeFilters = (f: Filters) => setState((st) => ({ ...st, filters: f, page: 1 }));
  const resetFilters = () => setState((st) => ({ ...st, filters: DEFAULT_LIST_STATE.filters, page: 1 }));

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
  const dataRef = useRef(data);
  dataRef.current = data;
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
            const index = dataRef.current?.items.findIndex((x) => x.id === t.id) ?? -1;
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

  const columns = useMemo(() => buildTableColumns(), []);
  const cellContext = useMemo(
    () => ({ now, pendingStatus: statusDialog.pending, commentsOpenId, onStatusChange: changeStatus, onToggleComments: toggleComments, onDelete: askDelete }),
    [now, statusDialog.pending, commentsOpenId, changeStatus, toggleComments, askDelete],
  );

  const exportAll = async () => {
    setExporting(true);
    try {
      if (!isMockApi) {
        const { blob, fileName } = await fetchTendersXlsx({ filters, sort }, LIST_COLUMNS.map(({ id }) => id));
        downloadBlob(blob, fileName ?? exportFileName(now));
        return;
      }
      const all = await api.listTenders({ filters, sort, page: 1, pageSize: Number.MAX_SAFE_INTEGER, now });
      await exportTendersXlsx<TenderSummary>(
        all.items,
        LIST_COLUMNS.map((c) => ({ header: c.header, text: c.text, width: c.id === 'title' ? 48 : c.id === 'customer' ? 30 : 18 })),
        now,
      );
    } catch {
      showNotification({ type: 'error', message: ru.list.exportError });
    } finally {
      setExporting(false);
    }
  };

  const failedSources = data?.sources.filter((s) => !s.ok) ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;

  // The list shrank under the current page (the last row of the last page was deleted, or `?page=9`): go to the last page.
  useEffect(() => {
    if (data && page > pages) setState((st) => ({ ...st, page: pages }));
  }, [data, page, pages]);

  return (
    <CommonLayout bleed>
      <ListHeader
        title={ru.list.title}
        count={data?.total}
        countForms={ru.list.titleForms}
        reset={
          <>
            {data && (
              <span className={classes.updated}>
                {ru.list.updatedAt} {formatMsk(data.updatedAt, true)}
              </span>
            )}
            <ResetFiltersButton visible={hasActiveFilters(filters)} label={ru.list.resetFilters} onReset={resetFilters} />
          </>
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
      {failedSources.length > 0 && (
        <div role="alert" className={classes.alert}>
          {ru.list.sourcesFailed(failedSources.map((s) => SOURCE_LABEL[s.source]).join(', '))}
        </div>
      )}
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
            columns={columns}
            data={data?.items ?? []}
            getRowId={(t) => t.id}
            density="compact"
            loading={!data}
            emptyText={ru.list.empty}
            onRowClick={(t) => router.push(`/tenders/${t.id}`)}
            sort={sort ? { id: COLUMN_BY_SORT_KEY[sort.key] ?? sort.key, dir: sort.dir } : null}
            onSort={onSort}
            minWidth={LIST_MIN_WIDTH}
          />
          </ListColumnContext.Provider>
        </div>
      )}
      {pages > 1 && (
        <div className={classes.pagination}>
          <Pagination total={pages} value={page} onChange={changePage} />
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
