import { IconArrowRight } from '@tabler/icons-react';
import { STATUS_LABEL } from '@/i18n/ru';
import type { TenderStatus } from '@/model/tender';
import { Badge } from '@/ui/badge';
import classes from './status-change.module.css';

/** «X → Y»: the two statuses as Dealmate chips (Badge) with an arrow between them. */
export function StatusChange({ from, to }: { from: TenderStatus; to: TenderStatus }) {
  return (
    <span className={classes.chips} data-testid="status-chips">
      <Badge text={STATUS_LABEL[from]} />
      <IconArrowRight size={16} stroke={1.6} className={classes.arrow} aria-hidden />
      <Badge text={STATUS_LABEL[to]} />
    </span>
  );
}
