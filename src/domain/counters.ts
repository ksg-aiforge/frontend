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

export function isOnReview(t: TenderSummary): boolean {
  return t.status === 'quote_ready';
}

export function counters(ts: TenderSummary[], now: Date) {
  return {
    newToday: ts.filter((t) => isNewToday(t, now)).length,
    burning: ts.filter((t) => isBurning(t, now)).length,
    quotesOnReview: ts.filter(isOnReview).length,
  };
}
