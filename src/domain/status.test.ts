import { allowedNextStatuses, nextStatusOnDecision } from './status';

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
