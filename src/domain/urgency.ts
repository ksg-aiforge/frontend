export type UrgencyLevel = 'expired' | 'burning' | 'warning' | 'normal';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

export function urgencyOf(
  deadlineAt: string,
  now: Date,
): { level: UrgencyLevel; hoursLeft: number; daysLeft: number } {
  const diff = new Date(deadlineAt).getTime() - now.getTime();
  const hoursLeft = diff / HOUR;
  if (diff < 0) {
    // Overdue: whole days past the deadline, at least 1, shown as negative.
    return { level: 'expired', hoursLeft, daysLeft: -Math.max(1, Math.floor(-diff / DAY)) };
  }
  const daysLeft = Math.floor(diff / DAY);
  const level = diff <= DAY ? 'burning' : diff <= 4 * DAY ? 'warning' : 'normal';
  return { level, hoursLeft, daysLeft };
}
