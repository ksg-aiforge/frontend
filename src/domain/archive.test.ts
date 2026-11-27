import { ARCHIVE_AFTER_DAYS, isArchived } from './archive';

const DEADLINE = '2026-10-19T12:00:00+03:00';
const at = (days: number) => new Date(new Date(DEADLINE).getTime() + days * 86_400_000);

describe('isArchived', () => {
  it('is 30 days', () => expect(ARCHIVE_AFTER_DAYS).toBe(30));
  it('is false before and on the deadline', () => {
    expect(isArchived(DEADLINE, at(-5))).toBe(false);
    expect(isArchived(DEADLINE, at(0))).toBe(false);
  });
  it('is false one millisecond short of 30 days', () => {
    expect(isArchived(DEADLINE, new Date(at(30).getTime() - 1))).toBe(false);
  });
  it('is true from exactly 30 days after the deadline', () => {
    expect(isArchived(DEADLINE, at(30))).toBe(true);
    expect(isArchived(DEADLINE, at(90))).toBe(true);
  });
  it('follows the clock it is given', () => {
    expect(isArchived('2026-11-17T12:00:00+03:00', new Date('2026-12-02T09:00:00+03:00'))).toBe(false);
    expect(isArchived('2026-10-19T12:00:00+03:00', new Date('2026-12-02T09:00:00+03:00'))).toBe(true);
  });
});
