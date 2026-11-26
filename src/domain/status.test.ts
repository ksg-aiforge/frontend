import { allowedNextStatuses, isTerminalStatus, nextStatusOnDecision, statusOptions } from './status';

describe('nextStatusOnDecision', () => {
  it('go without draft stays in review', () =>
    expect(nextStatusOnDecision('review', 'go', false)).toBe('review'));
  it('go with draft -> quote_ready', () =>
    expect(nextStatusOnDecision('review', 'go', true)).toBe('quote_ready'));
  it('go on new without draft -> review', () =>
    expect(nextStatusOnDecision('new', 'go', false)).toBe('review'));
  it('no -> declined', () => expect(nextStatusOnDecision('review', 'no', false)).toBe('declined'));
  it('later keeps status', () => expect(nextStatusOnDecision('review', 'later', false)).toBe('review'));
  it('go on submitted keeps status', () =>
    expect(nextStatusOnDecision('submitted', 'go', true)).toBe('submitted'));
});

describe('no on terminal statuses', () => {
  it.each(['won', 'lost', 'archived'] as const)('%s stays', (s) =>
    expect(nextStatusOnDecision(s, 'no', false)).toBe(s));
});

describe('allowedNextStatuses', () => {
  it('new excludes won, includes review/declined/archived', () => {
    const a = allowedNextStatuses('new');
    expect(a).not.toContain('won');
    expect(a).toEqual(expect.arrayContaining(['review', 'declined', 'archived']));
  });
  it('submitted allows won and lost', () =>
    expect(allowedNextStatuses('submitted')).toEqual(expect.arrayContaining(['won', 'lost'])));
  it('never includes itself', () => expect(allowedNextStatuses('archived')).not.toContain('archived'));
});

describe('statusOptions', () => {
  it('puts the current status first, then the allowed transitions', () => {
    expect(statusOptions('new')).toEqual(['new', ...allowedNextStatuses('new')]);
    expect(statusOptions('submitted').slice(0, 3)).toEqual(['submitted', 'won', 'lost']);
  });
  it('lists only itself plus declined/archived for terminal statuses that have no forward step', () => {
    expect(statusOptions('won')).toEqual(['won', 'declined', 'archived']);
    expect(statusOptions('archived')).toEqual(['archived', 'declined']);
  });
  it('never repeats the current status', () => {
    for (const s of ['new', 'review', 'quote_ready', 'submitted', 'won', 'lost', 'declined', 'archived'] as const) {
      expect(statusOptions(s).filter((x) => x === s)).toHaveLength(1);
    }
  });
});

describe('isTerminalStatus', () => {
  it('is true for won, lost and archived only', () => {
    expect(
      ['new', 'review', 'quote_ready', 'submitted', 'won', 'lost', 'declined', 'archived'].filter((s) =>
        isTerminalStatus(s as never),
      ),
    ).toEqual(['won', 'lost', 'archived']);
  });
});
