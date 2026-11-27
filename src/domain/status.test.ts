import { STATUSES, type TenderStatus } from '@/model/tender';
import {
  allowedNextStatuses,
  isStatusEditable,
  isTerminalStatus,
  nextStatusOnDecision,
  statusOptions,
  SYSTEM_STATUSES,
} from './status';

describe('nextStatusOnDecision', () => {
  it('go without draft stays new', () => expect(nextStatusOnDecision('new', 'go', false)).toBe('new'));
  it('go with draft -> quote_ready', () => expect(nextStatusOnDecision('new', 'go', true)).toBe('quote_ready'));
  it('no -> declined', () => expect(nextStatusOnDecision('new', 'no', false)).toBe('declined'));
  it('later keeps status', () => expect(nextStatusOnDecision('new', 'later', false)).toBe('new'));
  it('go on submitted keeps status', () => expect(nextStatusOnDecision('submitted', 'go', true)).toBe('submitted'));
  it.each(['processing', 'won', 'lost', 'excluded', 'declined'] as const)('no on %s stays', (s) =>
    expect(nextStatusOnDecision(s, 'no', false)).toBe(s));
});

describe('allowedNextStatuses', () => {
  it('a new tender can be quoted, excluded or declined, never won or processing', () => {
    expect(allowedNextStatuses('new')).toEqual(['quote_ready', 'excluded', 'declined']);
  });
  it('submitted allows won, lost and declined', () =>
    expect(allowedNextStatuses('submitted')).toEqual(['won', 'lost', 'declined']));
  it('processing is system-set: it has no manual way out and nobody can move into it', () => {
    expect(allowedNextStatuses('processing')).toEqual([]);
    for (const s of STATUSES) expect(allowedNextStatuses(s)).not.toContain('processing');
  });
  it('excluded and declined are reversible back to new; won and lost are terminal', () => {
    expect(allowedNextStatuses('excluded')).toEqual(['new']);
    expect(allowedNextStatuses('declined')).toEqual(['new']);
    expect(allowedNextStatuses('won')).toEqual([]);
    expect(allowedNextStatuses('lost')).toEqual([]);
  });
  it('never includes itself and only names known statuses', () => {
    for (const s of STATUSES) {
      const next = allowedNextStatuses(s);
      expect(next).not.toContain(s);
      for (const n of next) expect(STATUSES).toContain(n);
    }
  });
  it('the removed review and archived are not statuses any more', () => {
    expect(STATUSES as readonly string[]).not.toContain('review');
    expect(STATUSES as readonly string[]).not.toContain('archived');
  });
});

describe('statusOptions', () => {
  it('puts the current status first, then the allowed transitions', () => {
    expect(statusOptions('new')).toEqual(['new', 'quote_ready', 'excluded', 'declined']);
    expect(statusOptions('submitted')).toEqual(['submitted', 'won', 'lost', 'declined']);
  });
  it('never repeats the current status, and never offers a system status to pick', () => {
    for (const s of STATUSES) {
      const o = statusOptions(s);
      expect(o.filter((x) => x === s)).toHaveLength(1);
      for (const sys of SYSTEM_STATUSES) if (sys !== s) expect(o).not.toContain(sys);
    }
  });
});

describe('isTerminalStatus / isStatusEditable', () => {
  it('terminal is won and lost only', () => {
    expect((STATUSES as readonly TenderStatus[]).filter(isTerminalStatus)).toEqual(['won', 'lost']);
  });
  it('processing, won and lost cannot be edited by a human', () => {
    expect((STATUSES as readonly TenderStatus[]).filter((s) => !isStatusEditable(s))).toEqual(['processing', 'won', 'lost']);
  });
});

describe('quote_ready needs a saved КП', () => {
  it('is not offered or allowed without one, and is with one', () => {
    expect(allowedNextStatuses('new', false)).toEqual(['excluded', 'declined']);
    expect(allowedNextStatuses('new', true)).toContain('quote_ready');
    expect(statusOptions('new', false)).toEqual(['new', 'excluded', 'declined']);
    expect(isStatusEditable('new', false)).toBe(true);
  });
});
