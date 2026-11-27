import { CURRENT_USER, SYSTEM_AUTHOR } from '@/domain/author';
import { isProposalComplete } from '@/domain/proposal';
import { allowedNextStatuses, nextStatusOnDecision } from '@/domain/status';
import {
  ProposalDraftSchema,
  type DecisionValue,
  type FeedEntry,
  type ProposalDraft,
  type TenderDetail,
  type TenderStatus,
} from '@/model/tender';
import { DEFAULT_NOW } from '../clock';
import type { StatusChangeInput } from '../types';

/**
 * The write rules of the mock (reference rules for the backend, see docs/data-contract.md) as pure functions:
 * a detail in, the next detail out. The mock adapter applies them to a stored record, the hybrid adapter to a
 * server detail with the local overlay on top. Derived fields (commentsCount, offerRub) are left to the caller.
 */

let seq = 0;

/**
 * Timestamps of new entries: the effective (demo) clock plus the time that passed since the page loaded, so a new entry is
 * always later than the fixture entries (which run up to the demo day) and entries stay in time order.
 */
const BOOT = Date.now();
export const stamp = (now: Date): string => new Date(now.getTime() + (Date.now() - BOOT)).toISOString();
const newId = () => `c-${Date.now().toString(36)}-${seq++}`;

/** The feed entry of a status change (the system writes it itself when it moves a tender). */
export function statusEntry(from: TenderStatus, to: TenderStatus, author: string, comment = '', now: Date = DEFAULT_NOW): FeedEntry {
  return { id: newId(), kind: 'status_change', authorName: author, createdAt: stamp(now), text: comment.trim(), fromStatus: from, toStatus: to };
}

export function applySetDecision(d: TenderDetail, value: DecisionValue, reason: string, now: Date = DEFAULT_NOW): TenderDetail {
  const decision = { value, reason, at: stamp(now), by: CURRENT_USER };
  const status = nextStatusOnDecision(d.status, value, d.proposal.saved !== null);
  return {
    ...d,
    decision,
    decisionHistory: [...d.decisionHistory, decision],
    status,
    comments: status === d.status ? d.comments : [...d.comments, statusEntry(d.status, status, SYSTEM_AUTHOR, '', now)],
  };
}

export function applySetStatus(d: TenderDetail, s: TenderStatus, input: StatusChangeInput = {}, now: Date = DEFAULT_NOW): TenderDetail {
  if (!allowedNextStatuses(d.status, d.proposal.saved !== null).includes(s)) {
    throw new Error(`Transition ${d.status} -> ${s} is not allowed`);
  }
  const entry = statusEntry(d.status, s, input.author ?? CURRENT_USER, input.comment, now);
  return { ...d, status: s, comments: [...d.comments, entry] };
}

export function applyAddComment(d: TenderDetail, text: string, author: string, now: Date = DEFAULT_NOW): TenderDetail {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('Comment is empty');
  const comment: FeedEntry = { id: newId(), kind: 'comment', authorName: author, createdAt: stamp(now), text: trimmed };
  return { ...d, comments: [...d.comments, comment] };
}

export function applyUpdateComment(d: TenderDetail, commentId: string, text: string, now: Date = DEFAULT_NOW): TenderDetail {
  const entry = d.comments.find((c) => c.id === commentId);
  if (!entry) throw new Error(`Feed entry not found: ${commentId}`);
  const trimmed = text.trim();
  if (!trimmed && entry.kind === 'comment') throw new Error('Comment is empty');
  const edited: FeedEntry = { ...entry, text: trimmed, editedAt: stamp(now) };
  return { ...d, comments: d.comments.map((c) => (c.id === commentId ? edited : c)) };
}

export function applyDeleteComment(d: TenderDetail, commentId: string): TenderDetail {
  const entry = d.comments.find((c) => c.id === commentId);
  if (!entry) throw new Error(`Feed entry not found: ${commentId}`);
  if (entry.kind !== 'comment') throw new Error('A status change cannot be deleted');
  return { ...d, comments: d.comments.filter((c) => c.id !== commentId) };
}

export function applySaveProposal(d: TenderDetail, draft: ProposalDraft, now: Date): TenderDetail {
  const checked = ProposalDraftSchema.parse(draft);
  if (!isProposalComplete(checked)) throw new Error('Proposal is incomplete');
  // Stamped with the demo clock, so the contract examples stay reproducible.
  const saved = { ...checked, savedAt: now.toISOString() };
  // Saving a КП is what makes a new tender «КП готово» (the system sets it, as the contract says).
  const status = d.status === 'new' ? 'quote_ready' : d.status;
  const comments = status === d.status ? d.comments : [...d.comments, statusEntry(d.status, status, SYSTEM_AUTHOR, '', now)];
  return { ...d, status, comments, proposal: { system: d.proposal.system, saved } };
}
