// Reference rule for the backend (see docs/data-contract.md): «archived» is derived, not a status.

/** A tender is archived once this many days have passed after its submission deadline. */
export const ARCHIVE_AFTER_DAYS = 30;

const DAY = 86_400_000;

/** True when at least `ARCHIVE_AFTER_DAYS` days have passed after `deadlineAt` (the clock is the demo clock in the mock). */
export function isArchived(deadlineAt: string, now: Date): boolean {
  return now.getTime() - new Date(deadlineAt).getTime() >= ARCHIVE_AFTER_DAYS * DAY;
}
