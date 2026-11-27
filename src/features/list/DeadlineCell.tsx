import { formatMsk, formatMskShort } from '@/domain/format';
import { urgencyOf } from '@/domain/urgency';
import { ru } from '@/i18n/ru';
import cellClasses from '@/ui/table/cell.module.css';
import { Tooltip } from '@/ui/tooltip';
import { CELL_TOOLTIP_PROPS } from '@/ui/truncated-text';

type Props = { deadlineAt: string; verified: boolean; mayExtend: boolean; now: Date };

/**
 * «Срок подачи»: МСК date and «N дн.» under it, tones as in Dealmate's DeadlineCell (late / soon / ok).
 * Our rule: expired or ≤ 24 h is red, ≤ 4 days amber, later green.
 */
export function DeadlineCell({ deadlineAt, verified, mayExtend, now }: Props) {
  const u = urgencyOf(deadlineAt, now);
  const left =
    u.level === 'expired'
      ? ru.list.daysOverdue(-u.daysLeft)
      : u.level === 'burning'
        ? ru.list.hoursShort(Math.max(1, Math.ceil(u.hoursLeft)))
        : ru.list.daysShort(u.daysLeft);
  const tone = u.level === 'expired' || u.level === 'burning' ? 'late' : u.level === 'warning' ? 'soon' : 'ok';
  const date = formatMskShort(deadlineAt);
  const full = formatMsk(deadlineAt, verified);
  return (
    <Tooltip {...CELL_TOOLTIP_PROPS} label={mayExtend ? `${full}. ${ru.list.mayExtend}` : full}>
      <span className={cellClasses.dateCell} data-testid="deadline-cell" data-urgency={u.level}>
        <span className={cellClasses.deadlineDate} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {date}
        </span>
        <span className={cellClasses.dateDay} data-tone={tone}>
          {left}
        </span>
      </span>
    </Tooltip>
  );
}
