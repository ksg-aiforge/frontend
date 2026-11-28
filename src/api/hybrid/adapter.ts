import { ZodError } from 'zod';
import type { Filters } from '@/domain/filters';
import {
  FeedEntrySchema,
  ProposalSchema,
  TenderDetailSchema,
  TenderSchema,
  SourceSchema,
  type DecisionValue,
  type Proposal,
  type ProposalDraft,
  type TenderDetail,
  type TenderStatus,
} from '@/model/tender';
import { z } from 'zod';
import { DEFAULT_NOW, observeServerNowOf } from '../clock';
import { markDeleted } from '../mock/store';
import { mockApi } from '../mock/adapter';
import {
  applyDeleteComment,
  applySaveProposal,
  applySetDecision,
  applySetStatus,
  applyUpdateComment,
} from '../mock/ops';
import type { ListQuery, StatusChangeInput, TenderApi } from '../types';
import { dropOverlay, isDeleted, localComments, overlayDetail, overlaySummary, saveLocal } from './overlay';
import { ApiError, call, fetchBlob, FallbackSignal, MutationUncertainError, MutationUnconfirmedError, type Query } from './rest';
import { assertCurrentMode } from './mode';
import { withMutationVerification } from './verification';

/** Why and when a method went to the mock; shown as `window.__aiforgeApi.lastFallbacks` in development only. */
export type FallbackNote = { method: string; reason: string; at: string };
const MAX_NOTES = 20;
const notes: FallbackNote[] = [];

function note(method: string, reason: string) {
  notes.push({ method, reason, at: new Date().toISOString() });
  if (notes.length > MAX_NOTES) notes.shift();
  if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
    (window as unknown as { __aiforgeApi?: unknown }).__aiforgeApi = { lastFallbacks: [...notes] };
  }
}

/** Fallbacks recorded so far (newest last); for tests and the development console. */
export const lastFallbacks = (): FallbackNote[] => [...notes];

const ListResultSchema = z.object({
  items: z.array(TenderSchema),
  total: z.number().int().nonnegative().optional(),
  updatedAt: z.string(),
  sources: z.array(z.object({ source: SourceSchema, ok: z.boolean(), error: z.string().optional() })),
  nextPageToken: z.string().optional(),
});
const CountResultSchema = z.object({ total: z.number().int().nonnegative() });

/** Normalizes a malformed server answer to the same boundary error as invalid JSON. */
function parseRead<T>(schema: z.ZodType<T>, json: unknown): T {
  try {
    return schema.parse(json);
  } catch (e) {
    if (e instanceof ZodError) throw new FallbackSignal('invalid', e.message);
    throw e;
  }
}

/** Real call first; methods with a local implementation can fall back for supported errors. */
async function viaServer<T>(
  method: string,
  real: () => Promise<T>,
  local: () => Promise<T>,
  verify?: (error: MutationUncertainError) => Promise<T>,
): Promise<T> {
  try {
    if (verify) await assertCurrentMode();
    return await real();
  } catch (e) {
    if (e instanceof MutationUncertainError && verify) return verify(e);
    if (e instanceof ZodError && verify) return verify(new MutationUncertainError('invalid'));
    if (e instanceof FallbackSignal && (!verify || e.reason === 'not_implemented')) {
      note(method, e.reason);
      return local();
    }
    throw e;
  }
}

type TenderFilters = Pick<ListQuery, 'filters'> & Partial<Pick<ListQuery, 'sort'>>;

function tenderFilterQuery(q: TenderFilters): Query {
  const f: Filters = q.filters;
  return {
    q: f.text?.trim() || undefined,
    source: f.source,
    status: f.status,
    score: f.score,
    vendor: f.vendor,
    deadlineFrom: f.deadlineFrom,
    deadlineTo: f.deadlineTo,
    nmcMin: f.nmcMin,
    nmcMax: f.nmcMax,
    includeArchived: f.includeArchived ? true : undefined,
    hideUnmatchedProducts: f.includeUnmatchedProducts ? undefined : true,
    includeUnconfirmedSoftware: f.includeUnconfirmedSoftware ? true : undefined,
    sort: q.sort ? `${q.sort.key}:${q.sort.dir}` : undefined,
  };
}

function listQuery(q: ListQuery): Query {
  return {
    ...tenderFilterQuery(q),
    page: q.page,
    pageSize: q.pageSize,
    pageToken: q.pageToken,
  };
}

const XLSX_MEDIA_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const TENDER_EXPORT_TIMEOUT_MS = 60_000;

export async function fetchTendersXlsx(
  query: TenderFilters, columns: string[],
): Promise<{ blob: Blob; fileName?: string }> {
  const { blob, disposition } = await fetchBlob(
    '/tenders/export.xlsx', { ...tenderFilterQuery(query), columns: columns.join(',') },
    XLSX_MEDIA_TYPE, TENDER_EXPORT_TIMEOUT_MS,
  );
  const fileName = disposition?.match(/(?:^|;)\s*filename\s*=\s*([^;]*)/i)?.[1].trim().replace(/^"(.*)"$/, '$1');
  return { blob, fileName: fileName && /^zayavki-\d{4}-\d{2}-\d{2}\.xlsx$/.test(fileName) ? fileName : undefined };
}

const path = (id: string) => `/tenders/${encodeURIComponent(id)}`;
const commentsPath = (id: string) => `${path(id)}/comments`;
const CommentListSchema = z.object({ items: z.array(FeedEntrySchema) });

async function readServerComments(id: string) {
  return parseRead(CommentListSchema, await call('GET', commentsPath(id))).items;
}

/** The server detail with its local overlay. */
async function mergedDetail(id: string, now: Date): Promise<TenderDetail | null> {
  return hybridApi.getTender(id, now);
}

/**
 * A mutation that fell back: the rule runs on the merged detail (server tender + overlay) and the result is stored
 * as the overlay of that tender.
 */
async function applyLocally(id: string, now: Date, op: (d: TenderDetail) => TenderDetail): Promise<TenderDetail> {
  const base = await mergedDetail(id, now);
  if (!base) throw new Error(`Tender not found: ${id}`);
  return saveLocal(base, op(base));
}

/** A server detail after a successful mutation: the parts that mutation wrote lose their overlay, the rest stays on top. */
function afterServer(id: string, json: unknown, drop: Parameters<typeof dropOverlay>[1]): TenderDetail {
  const server = TenderDetailSchema.parse(json);
  observeServerNowOf(json);
  if (drop.length) dropOverlay(id, drop);
  return overlayDetail(server);
}

/** Reads the server truth without local tombstones or overlays after an uncertain mutation outcome. */
async function verifyServerDetail(id: string): Promise<TenderDetail | null> {
  try {
    const json = await call('GET', path(id));
    const detail = parseRead(TenderDetailSchema, json);
    observeServerNowOf(json);
    return detail;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

async function verifyUncertainMutation(
  id: string,
  _error: MutationUncertainError,
  confirms: (detail: TenderDetail) => boolean,
  drop: Parameters<typeof dropOverlay>[1],
): Promise<TenderDetail> {
  const retry = (): Promise<TenderDetail> => withMutationVerification(async () => {
    try {
      const detail = await verifyServerDetail(id);
      if (detail && confirms(detail)) {
        dropOverlay(id, drop);
        return detail;
      }
    } catch {
      // A failed verification read is indistinguishable from a committed command with a lost response.
    }
    throw new MutationUnconfirmedError(retry);
  });
  return retry();
}

/** The save body: the rows without the read-only manual-check hints (an old backend rejects unknown JSON fields). */
function proposalBody(draft: ProposalDraft): ProposalDraft {
  return {
    ...draft,
    rows: draft.rows.map(({ manualCheck: _check, manualCheckNote: _note, ...row }) => row),
  };
}

/** Both sides are compared without the read-only hints: the draft as it was sent, the saved rows however the server returns them. */
export function sameProposal(saved: TenderDetail['proposal']['saved'], draft: ProposalDraft): boolean {
  return saved !== null && JSON.stringify(proposalBody(saved).rows) === JSON.stringify(proposalBody(draft).rows) && saved.payment === draft.payment &&
    saved.deliveryDate === draft.deliveryDate && saved.validUntil === draft.validUntil;
}

/**
 * Hybrid adapter (ТЗ F-1): implemented tender reads always use the server; unsupported methods can fall back independently.
 * Tenders that live on the server carry a local overlay (status, feed, saved КП, decision, deleted) so that mutations that
 * fell back stay visible in reads.
 * Filtering, sorting and paging of the list are the server's: its pages are never re-filtered here.
 */
export const hybridApi: TenderApi = {
  async countTenders(filters) {
    const json = await call('GET', '/tenders/count', { query: tenderFilterQuery({ filters }) });
    return parseRead(CountResultSchema, json).total;
  },

  async listTenders(q) {
    const json = await call('GET', '/tenders', { query: listQuery(q) });
    const r = parseRead(ListResultSchema, json);
    observeServerNowOf(json);
    // Only overlay-only changes touch the page: tenders deleted here disappear, the others get their local status, count and offer.
    const kept = r.items.filter((t) => !isDeleted(t.id));
    const total = r.total === undefined ? {} : { total: Math.max(0, r.total - (r.items.length - kept.length)) };
    return { ...r, ...total, items: kept.map(overlaySummary) };
  },

  async getTender(id) {
    if (isDeleted(id)) return null;
    try {
      const json = await call('GET', path(id));
      const detail = parseRead(TenderDetailSchema, json);
      observeServerNowOf(json);
      return overlayDetail(detail);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  setDecision: (id: string, value: DecisionValue, reason: string, now = DEFAULT_NOW) =>
    viaServer(
      'setDecision',
      async () => afterServer(id, await call('POST', `${path(id)}/decision`, { body: { value, reason }, mutation: true }), ['decision', 'status', 'comments']),
      () => applyLocally(id, now, (d) => applySetDecision(d, value, reason, now)),
      (error) => verifyUncertainMutation(id, error, (detail) => detail.decision?.value === value && detail.decision.reason === reason, ['decision', 'status', 'comments']),
    ),

  setStatus: (id: string, s: TenderStatus, input: StatusChangeInput = {}, now = DEFAULT_NOW) => {
    let previousIds: Set<string> | null = null;
    return viaServer(
      'setStatus',
      async () => {
        try {
          const before = await verifyServerDetail(id);
          previousIds = before ? new Set(before.comments.map((entry) => entry.id)) : null;
        } catch {
          previousIds = null;
        }
        return afterServer(
          id,
          await call('POST', `${path(id)}/status`, { body: { status: s, comment: input.comment ?? '', expectedStatus: input.expectedStatus }, mutation: true }),
          ['status', 'comments'],
        );
      },
      () => applyLocally(id, now, (d) => applySetStatus(d, s, input, now)),
      (error) => verifyUncertainMutation(
        id,
        error,
        (detail) => previousIds !== null && detail.status === s && detail.comments.some((entry) =>
          !previousIds!.has(entry.id) && entry.kind === 'status_change' && entry.toStatus === s &&
          (input.expectedStatus === undefined || entry.fromStatus === input.expectedStatus)),
        ['status', 'comments'],
      ),
    );
  },

  async addComment(id, text) {
    await assertCurrentMode();
    const json = await call('POST', commentsPath(id), { body: { text: text.trim() }, mutation: true });
    try {
      return afterServer(id, json, []);
    } catch (error) {
      if (error instanceof ZodError) throw new MutationUncertainError('invalid');
      throw error;
    }
  },

  updateComment: (id: string, commentId: string, text: string, now = DEFAULT_NOW) =>
    viaServer(
      'updateComment',
      async () => afterServer(id, await call('PATCH', `${path(id)}/comments/${encodeURIComponent(commentId)}`, { body: { text }, mutation: true }), ['comments']),
      () => applyLocally(id, now, (d) => applyUpdateComment(d, commentId, text, now)),
      (error) => verifyUncertainMutation(id, error, (detail) => detail.comments.some((comment) => comment.id === commentId && comment.text === text), ['comments']),
    ),

  deleteComment: (id: string, commentId: string, now = DEFAULT_NOW) =>
    viaServer(
      'deleteComment',
      async () => afterServer(id, await call('DELETE', `${path(id)}/comments/${encodeURIComponent(commentId)}`, { mutation: true }), ['comments']),
      () => applyLocally(id, now, (d) => applyDeleteComment(d, commentId)),
      (error) => verifyUncertainMutation(id, error, (detail) => !detail.comments.some((comment) => comment.id === commentId), ['comments']),
    ),

  async listComments(id) {
    if (isDeleted(id)) throw new ApiError(404, 'not_found', 'Tender not found');
    const server = await readServerComments(id);
    const local = localComments(id);
    if (!local.length) return server;
    const serverIds = new Set(server.map((comment) => comment.id));
    return [...server, ...local.filter((comment) => !serverIds.has(comment.id))]
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  },

  // The proposal comes inside TenderDetail.
  async getProposal(id, now = DEFAULT_NOW): Promise<Proposal> {
    const d = await mergedDetail(id, now);
    if (!d) throw new Error(`Tender not found: ${id}`);
    return d.proposal;
  },

  saveProposal: (id: string, draft: ProposalDraft, now = DEFAULT_NOW) =>
    viaServer<Proposal>(
      'saveProposal',
      async () => {
        const proposal = ProposalSchema.parse(await call('PUT', `${path(id)}/proposal`, { body: proposalBody(draft), mutation: true }));
        // The server may also have moved the status and written the system entry: its work layer is the truth again.
        dropOverlay(id, ['proposal', 'status', 'comments']);
        return proposal;
      },
      async () => (await applyLocally(id, now, (d) => applySaveProposal(d, draft, now))).proposal,
      async (error) => (await verifyUncertainMutation(id, error, (detail) => sameProposal(detail.proposal.saved, draft), ['proposal', 'status', 'comments'])).proposal,
    ),

  // No endpoint lists the whole catalogue yet (ТЗ F-2 moves to search by article): the mock answers.
  listCatalog: () => mockApi.listCatalog(),

  deleteTender: (id: string) => {
    let existedBefore = false;
    return viaServer<void>(
      'deleteTender',
      async () => {
        try {
          existedBefore = (await verifyServerDetail(id)) !== null;
        } catch {
          existedBefore = false;
        }
        await call('DELETE', path(id), { mutation: true });
        dropOverlay(id, ['status', 'comments', 'proposal', 'decision']);
        // Reads of a deleted tender give 404 on the server; remember it here too, so a lagging cache cannot show it again.
        markDeleted(id);
      },
      async () => {
        if (!markDeleted(id)) throw new Error(`Tender not found: ${id}`);
      },
      async (error) => {
        const retry = (): Promise<void> => withMutationVerification(async () => {
          try {
            const detail = await verifyServerDetail(id);
            if (existedBefore && detail === null) {
              dropOverlay(id, ['status', 'comments', 'proposal', 'decision']);
              return;
            }
          } catch {
            // See verifyUncertainMutation: the result remains unknown.
          }
          throw new MutationUnconfirmedError(retry);
        });
        return retry();
      },
    );
  },

  resetDemo: () => mockApi.resetDemo(),
};
