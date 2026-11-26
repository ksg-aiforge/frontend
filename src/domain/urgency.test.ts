import { urgencyOf } from './urgency';

const now = new Date('2026-12-02T06:00:00Z');
const at = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();

describe('urgencyOf', () => {
  it('burning at exactly 24 h', () => expect(urgencyOf(at(24), now).level).toBe('burning'));
  it('burning at 23 h', () => expect(urgencyOf(at(23), now).level).toBe('burning'));
  it('warning just above 24 h', () => expect(urgencyOf(at(25), now).level).toBe('warning'));
  it('warning at exactly 4 days', () => expect(urgencyOf(at(96), now).level).toBe('warning'));
  it('normal at 4 days + 1 h', () => expect(urgencyOf(at(97), now).level).toBe('normal'));
  it('expired at -1 h', () => {
    const u = urgencyOf(at(-1), now);
    expect(u.level).toBe('expired');
    expect(u.daysLeft).toBe(-1);
  });
  it('daysLeft -1 for 25 h overdue', () => expect(urgencyOf(at(-25), now).daysLeft).toBe(-1));
  it('hoursLeft and daysLeft for future', () => {
    const u = urgencyOf(at(97), now);
    expect(u.hoursLeft).toBe(97);
    expect(u.daysLeft).toBe(4);
  });
});
