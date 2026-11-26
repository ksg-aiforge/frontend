import { counters } from './counters';
import { makeTender } from '@/test/factory';

// 2026-12-02 09:00 MSK
const now = new Date('2026-12-02T06:00:00Z');

describe('counters', () => {
  const list = [
    // published 00:30 MSK on 2 Dec (21:30Z on 1 Dec) -> new today
    makeTender({ id: 'a', publishedAt: '2026-12-01T21:30:00Z', deadlineAt: '2026-12-02T20:00:00Z' }),
    // published 23:30 MSK on 1 Dec -> not today
    makeTender({ id: 'b', publishedAt: '2026-12-01T20:30:00Z', deadlineAt: '2026-12-20T00:00:00Z' }),
    // burning but submitted -> excluded
    makeTender({ id: 'c', status: 'submitted', deadlineAt: '2026-12-02T20:00:00Z' }),
    // expired -> excluded
    makeTender({ id: 'd', deadlineAt: '2026-12-02T05:00:00Z' }),
    makeTender({ id: 'e', quotePrep: 'final_review', deadlineAt: '2026-12-20T00:00:00Z' }),
  ];
  it('counts over the full set', () => {
    expect(counters(list, now)).toEqual({ newToday: 1, burning: 1, quotesFinalReview: 1 });
  });
});
