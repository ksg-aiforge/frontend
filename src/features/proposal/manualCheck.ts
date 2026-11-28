import { ru } from '@/i18n/ru';
import type { ProposalRow } from '@/model/tender';

/**
 * The manual-check text of a row, or null when it needs none. The mark belongs to the system row; it is dropped
 * when the manager puts another article on the row, because the unchecked conditions no longer describe it.
 */
export function manualCheckText(system: ProposalRow | undefined, current: ProposalRow): string | null {
  if (!system || system.manualCheck !== true) return null;
  if (system.sku.trim().toLowerCase() !== current.sku.trim().toLowerCase()) return null;
  return system.manualCheckNote || ru.proposal.manualCheckFallback;
}
