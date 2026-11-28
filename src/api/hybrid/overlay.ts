import type { TenderDetail, TenderSummary } from '@/model/tender';
import { dropStored, getAspects, getStored, isDeleted, saveDetail, setAspects, withDerived, type OverlayAspect } from '../mock/store';

/**
 * The local overlay on top of tenders that live on the server: the status, the feed, the saved КП and the
 * decision of a tender, plus the deleted flag, kept in the mode-specific localStorage records selected by the mock store.
 * Everything else always comes from the server.
 */

export { isDeleted };

export function localComments(id: string) {
  return getAspects(id).includes('comments') ? getStored(id)?.comments ?? [] : [];
}

/** The server detail with the local overrides applied; derived fields (commentsCount, offerRub) follow the merged state. */
export function overlayDetail(server: TenderDetail): TenderDetail {
  const aspects = getAspects(server.id);
  const stored = getStored(server.id);
  if (!aspects.length || !stored) return server;
  const next: TenderDetail = { ...server };
  if (aspects.includes('status')) next.status = stored.status;
  if (aspects.includes('comments')) {
    next.comments = stored.comments;
    next.commentsCount += stored.comments.length;
  }
  if (aspects.includes('proposal')) next.proposal = { system: server.proposal.system, saved: stored.proposal.saved };
  if (aspects.includes('decision')) {
    next.decision = stored.decision;
    next.decisionHistory = stored.decisionHistory;
  }
  return { ...withDerived(next), commentsCount: next.commentsCount };
}

/** The same for a list row (status, comment count, offer). */
export function overlaySummary(row: TenderSummary): TenderSummary {
  const aspects = getAspects(row.id);
  const stored = getStored(row.id);
  if (!aspects.length || !stored) return row;
  const next = { ...row };
  if (aspects.includes('status')) next.status = stored.status;
  if (aspects.includes('comments')) next.commentsCount += stored.comments.length;
  if (aspects.includes('proposal')) next.offerRub = stored.offerRub;
  if (aspects.includes('decision')) next.decision = stored.decision;
  return next;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Persists a mutation that ran on the mock: the next detail becomes the stored record and what it changed becomes local. */
export function saveLocal(base: TenderDetail, next: TenderDetail): TenderDetail {
  const d = {
    ...withDerived(next),
    commentsCount: base.commentsCount + next.comments.length - base.comments.length,
  };
  const changed: OverlayAspect[] = [];
  if (base.status !== d.status) changed.push('status');
  if (!same(base.comments, d.comments)) changed.push('comments');
  if (!same(base.proposal.saved, d.proposal.saved)) changed.push('proposal');
  if (!same(base.decision, d.decision) || !same(base.decisionHistory, d.decisionHistory)) changed.push('decision');
  saveDetail(d);
  setAspects(d.id, [...new Set([...getAspects(d.id), ...changed])]);
  return d;
}

/** The server answered the mutation: its answer wins for the parts that mutation writes, their overlay is dropped. */
export function dropOverlay(id: string, aspects: OverlayAspect[]): void {
  const left = getAspects(id).filter((a) => !aspects.includes(a));
  setAspects(id, left);
  if (!left.length) dropStored(id);
}
