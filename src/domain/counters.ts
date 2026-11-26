// Reference rules for the backend (see docs/data-contract.md); the UI only displays results of these in mock mode.
import type { TenderStatus, TenderSummary } from '@/model/tender';
import { mskDateKey } from './format';
import { urgencyOf } from './urgency';

const NOT_BURNING: TenderStatus[] = ['submitted', 'won', 'lost', 'declined', 'archived'];

export function isNewToday(t: TenderSummary, now: Date): boolean {
  return mskDateKey(t.publishedAt) === mskDateKey(now);
}

export function isBurning(t: TenderSummary, now: Date): boolean {
  return !NOT_BURNING.includes(t.status) && urgencyOf(t.deadlineAt, now).level === 'burning';
}

export function isFinalReview(t: TenderSummary): boolean {
  return t.quotePrep === 'final_review';
}

export function counters(ts: TenderSummary[], now: Date) {
  return {
    newToday: ts.filter((t) => isNewToday(t, now)).length,
    burning: ts.filter((t) => isBurning(t, now)).length,
    quotesFinalReview: ts.filter(isFinalReview).length,
  };
}
